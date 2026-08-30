const EDGE_FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/print-bridge`;

const headers = {
  Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
};

export interface RazorpayOrderResponse {
  success: boolean;
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

export interface VerifyPaymentResponse {
  success: boolean;
  jobId: string;
  paymentId?: string;
  message?: string;
}

export async function createRazorpayOrder(jobId: string): Promise<RazorpayOrderResponse | null> {
  const response = await fetch(`${EDGE_FUNCTION_URL}/create-order`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ jobId }),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error('Failed to create Razorpay order:', data.error || response.status);
    return null;
  }

  return data as RazorpayOrderResponse;
}

export async function verifyRazorpayPayment(
  jobId: string,
  razorpayPaymentId: string,
  razorpayOrderId: string,
  razorpaySignature: string
): Promise<VerifyPaymentResponse | null> {
  const response = await fetch(`${EDGE_FUNCTION_URL}/verify-payment`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      jobId,
      razorpayPaymentId,
      razorpayOrderId,
      razorpaySignature,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error('Payment verification failed:', data.error || response.status);
    return null;
  }

  return data as VerifyPaymentResponse;
}

// Razorpay checkout.js types
interface RazorpayHandler {
  open: () => void;
  on: (event: 'payment.failed', handler: (response: RazorpayErrorResponse) => void) => void;
}

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayErrorResponse {
  error: {
    code: string;
    description: string;
    source: string;
    step: string;
    reason: string;
    metadata: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

interface RazorpayModal {
  ondismiss: () => void;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: RazorpayModal;
}

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayHandler;
  }
}

export interface OpenCheckoutParams {
  keyId: string;
  amount: number;
  currency: string;
  orderId: string;
  name: string;
  description: string;
  onSuccess: (response: RazorpaySuccessResponse) => void;
  onFailure: (error: RazorpayErrorResponse) => void;
  onDismiss: () => void;
}

export function openRazorpayCheckout(params: OpenCheckoutParams): void {
  const rzp = new window.Razorpay({
    key: params.keyId,
    amount: params.amount,
    currency: params.currency,
    order_id: params.orderId,
    name: params.name,
    description: params.description,
    // Standard Checkout sends successful payment details through handler.
    handler: params.onSuccess,
    modal: {
      ondismiss: params.onDismiss,
    },
  });

  // Failed payments are reported through payment.failed.
  rzp.on('payment.failed', params.onFailure);
  rzp.open();
}
