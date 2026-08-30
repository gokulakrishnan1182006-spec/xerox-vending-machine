import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL") as string;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") as string;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Razorpay Test Mode credentials (server-side only — never exposed to frontend)
// Credentials are loaded from the app_config table (service-role only) on each request.
// RAZORPAY_KEY_ID is safe to return to the frontend; RAZORPAY_KEY_SECRET must NEVER be sent to the browser.

async function getRazorpayCredentials(): Promise<{ keyId: string; keySecret: string }> {
  const { data, error } = await supabase
    .from("app_config")
    .select("key, value")
    .in("key", ["razorpay_key_id", "razorpay_key_secret"]);

  if (error || !data) {
    return { keyId: "", keySecret: "" };
  }

  const map = Object.fromEntries(data.map((r: { key: string; value: string }) => [r.key, r.value]));
  return {
    keyId: map.razorpay_key_id ?? "",
    keySecret: map.razorpay_key_secret ?? "",
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname;

    // POST /print-bridge/create-order — create a Razorpay order for a print job
    const orderMatch = path.match(/^\/print-bridge\/create-order$/);
    if (orderMatch && req.method === "POST") {
      const body = await req.json();
      return await createRazorpayOrder(body);
    }

    // POST /print-bridge/verify-payment — verify Razorpay signature and mark job paid
    const verifyMatch = path.match(/^\/print-bridge\/verify-payment$/);
    if (verifyMatch && req.method === "POST") {
      const body = await req.json();
      return await verifyRazorpayPayment(body);
    }

    const jobMatch = path.match(/^\/print-bridge\/jobs\/([^/]+)$/);
    if (jobMatch && req.method === "GET") {
      return await getJobStatus(jobMatch[1]);
    }

    const printMatch = path.match(/^\/print-bridge\/jobs\/([^/]+)\/print$/);
    if (printMatch && req.method === "POST") {
      return await startPrint(printMatch[1]);
    }

    const updateMatch = path.match(/^\/print-bridge\/jobs\/([^/]+)\/update-status$/);
    if (updateMatch && req.method === "POST") {
      const body = await req.json();
      return await updatePrintStatus(updateMatch[1], body);
    }

    return new Response(
      JSON.stringify({ error: "Not found" }),
      { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// ─── Razorpay Order Creation ──────────────────────────────────────────────

interface CreateOrderBody {
  jobId: string;
}

async function createRazorpayOrder(body: CreateOrderBody): Promise<Response> {
  const { jobId } = body;
  if (!jobId) {
    return jsonError("Missing jobId", 400);
  }

  const { keyId: RAZORPAY_KEY_ID, keySecret: RAZORPAY_KEY_SECRET } = await getRazorpayCredentials();
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    return jsonError("Razorpay credentials not configured", 500);
  }

  // Fetch the print job from the database — server is the source of truth for the amount
  const { data: job, error } = await supabase
    .from("print_jobs")
    .select("id, file_name, copies, colour, page_count, total_pages, total_amount, payment_status, razorpay_order_id")
    .eq("id", jobId)
    .maybeSingle();

  if (error) return jsonError(error.message, 500);
  if (!job) return jsonError("Print job not found", 404);

  // Idempotency: if an order already exists for this job, return it
  if (job.razorpay_order_id) {
    return jsonResponse({
      success: true,
      orderId: job.razorpay_order_id,
      amount: Number(job.total_amount) * 100,
      currency: "INR",
      keyId: RAZORPAY_KEY_ID,
    });
  }

  // Validate amount server-side (convert rupees to paise)
  const amountPaise = Math.round(Number(job.total_amount) * 100);
  if (amountPaise < 100) {
    return jsonError("Amount too low for Razorpay (minimum ₹1.00)", 400);
  }

  // Create the Razorpay order via the Orders API
  const orderPayload = {
    amount: amountPaise,
    currency: "INR",
    receipt: `print_${jobId.slice(0, 30)}`,
    notes: {
      document_name: job.file_name ?? "unknown",
      copies: String(job.copies),
      pages: String(job.page_count ?? 0),
      print_type: job.colour ? "colour" : "bw",
      print_job_id: jobId,
    },
  };

  const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Basic " + btoa(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`),
    },
    body: JSON.stringify(orderPayload),
  });

  const orderData = await orderRes.json();

  if (!orderRes.ok) {
    return jsonError(orderData.error?.description || "Failed to create Razorpay order", 502);
  }

  // Store the Razorpay order ID on the print job
  await supabase
    .from("print_jobs")
    .update({ razorpay_order_id: orderData.id })
    .eq("id", jobId);

  return jsonResponse({
    success: true,
    orderId: orderData.id,
    amount: amountPaise,
    currency: "INR",
    keyId: RAZORPAY_KEY_ID,
  });
}

// ─── Razorpay Payment Verification ─────────────────────────────────────────

interface VerifyPaymentBody {
  jobId: string;
  razorpayPaymentId: string;
  razorpayOrderId: string;
  razorpaySignature: string;
}

async function verifyRazorpayPayment(body: VerifyPaymentBody): Promise<Response> {
  const { jobId, razorpayPaymentId, razorpayOrderId, razorpaySignature } = body;

  if (!jobId || !razorpayPaymentId || !razorpayOrderId || !razorpaySignature) {
    return jsonError("Missing required payment verification fields", 400);
  }

  const { keySecret: RAZORPAY_KEY_SECRET } = await getRazorpayCredentials();
  if (!RAZORPAY_KEY_SECRET) {
    return jsonError("Razorpay credentials not configured", 500);
  }

  // Fetch the print job to get the stored Razorpay order ID
  const { data: job, error } = await supabase
    .from("print_jobs")
    .select("id, payment_status, razorpay_order_id, total_amount")
    .eq("id", jobId)
    .maybeSingle();

  if (error) return jsonError(error.message, 500);
  if (!job) return jsonError("Print job not found", 404);

  // Idempotency: if already paid, don't process again
  if (job.payment_status === "paid") {
    return jsonResponse({ success: true, message: "Already paid", jobId });
  }

  // Verify the order ID matches what we stored
  if (job.razorpay_order_id !== razorpayOrderId) {
    return jsonError("Order ID mismatch", 400);
  }

  // Verify the Razorpay signature using HMAC-SHA256
  // expected = HMAC-SHA256(order_id + "|" + razorpay_payment_id, key_secret)
  const expectedSignature = await hmacSha256(
    `${razorpayOrderId}|${razorpayPaymentId}`,
    RAZORPAY_KEY_SECRET
  );

  // Timing-safe comparison
  if (!timingSafeEqual(expectedSignature, razorpaySignature)) {
    // Mark payment as failed
    await supabase
      .from("print_jobs")
      .update({ payment_status: "failed", status: "payment_failed" })
      .eq("id", jobId);

    return jsonError("Payment signature verification failed", 400);
  }

  // Signature verified — mark the job as paid and store payment details
  await supabase
    .from("print_jobs")
    .update({
      payment_status: "paid",
      print_status: "paid",
      status: "paid",
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    })
    .eq("id", jobId);

  // Record the transaction
  await supabase.from("transactions").insert({
    print_job_id: jobId,
    amount: Number(job.total_amount),
    method: "razorpay",
    status: "success",
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: razorpayPaymentId,
    razorpay_signature: razorpaySignature,
  });

  return jsonResponse({ success: true, jobId, paymentId: razorpayPaymentId });
}

// ─── HMAC-SHA256 and timing-safe comparison ────────────────────────────────

async function hmacSha256(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

// ─── Print Job Status ──────────────────────────────────────────────────────

async function getJobStatus(jobId: string): Promise<Response> {
  const { data, error } = await supabase
    .from("print_jobs")
    .select("id, file_name, file_path, copies, colour, page_count, total_pages, total_amount, payment_status, print_status, status, bridge_error, razorpay_order_id, razorpay_payment_id, created_at, updated_at")
    .eq("id", jobId)
    .maybeSingle();

  if (error) return jsonError(error.message, 500);
  if (!data) return jsonError("Print job not found", 404);

  return jsonResponse({
    success: true,
    jobId: data.id,
    fileName: data.file_name,
    filePath: data.file_path,
    copies: data.copies,
    colour: data.colour,
    pageCount: data.page_count,
    totalPages: data.total_pages,
    totalAmount: data.total_amount,
    paymentStatus: data.payment_status,
    printStatus: data.print_status,
    status: data.status,
    bridgeError: data.bridge_error,
    razorpayOrderId: data.razorpay_order_id,
    razorpayPaymentId: data.razorpay_payment_id,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  });
}

async function startPrint(jobId: string): Promise<Response> {
  const { data: job, error } = await supabase
    .from("print_jobs")
    .select("id, payment_status, print_status, file_path")
    .eq("id", jobId)
    .maybeSingle();

  if (error) return jsonError(error.message, 500);
  if (!job) return jsonError("Print job not found", 404);

  if (job.payment_status !== "paid") {
    return jsonError("Payment not verified. Cannot print.", 403);
  }

  if (job.print_status === "completed") {
    return jsonResponse({ success: true, jobId: job.id, status: "COMPLETED", message: "Already printed" });
  }

  // Mark as preparing immediately
  await supabase
    .from("print_jobs")
    .update({ print_status: "preparing", status: "preparing", bridge_error: null })
    .eq("id", jobId);

  // Demo mode: simulate the print lifecycle.
  // A real local printer bridge would call /update-status instead.
  simulatePrintLifecycle(jobId);

  return jsonResponse({ success: true, jobId: job.id, status: "PREPARING" });
}

async function simulatePrintLifecycle(jobId: string): Promise<void> {
  const steps: Array<{ status: string; delay: number }> = [
    { status: "sending", delay: 2000 },
    { status: "printing", delay: 2000 },
    { status: "completed", delay: 3000 },
  ];

  for (const step of steps) {
    await new Promise((resolve) => setTimeout(resolve, step.delay));

    const update: Record<string, unknown> = {
      print_status: step.status,
      status: step.status,
    };

    if (step.status === "completed") {
      update.completed_at = new Date().toISOString();
    }

    await supabase
      .from("print_jobs")
      .update(update)
      .eq("id", jobId);
  }
}

async function updatePrintStatus(jobId: string, body: { printStatus: string; bridgeError?: string }): Promise<Response> {
  const validStatuses = ["paid", "preparing", "sending", "printing", "completed", "failed"];
  if (!validStatuses.includes(body.printStatus)) {
    return jsonError(`Invalid printStatus. Must be one of: ${validStatuses.join(", ")}`, 400);
  }

  const update: Record<string, unknown> = {
    print_status: body.printStatus,
    status: body.printStatus,
  };

  if (body.printStatus === "completed") {
    update.completed_at = new Date().toISOString();
  }

  if (body.printStatus === "failed" && body.bridgeError) {
    update.bridge_error = body.bridgeError;
  }

  const { error } = await supabase
    .from("print_jobs")
    .update(update)
    .eq("id", jobId);

  if (error) return jsonError(error.message, 500);

  return jsonResponse({ success: true, jobId, printStatus: body.printStatus });
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function jsonResponse(data: Record<string, unknown>): Response {
  return new Response(JSON.stringify(data), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
