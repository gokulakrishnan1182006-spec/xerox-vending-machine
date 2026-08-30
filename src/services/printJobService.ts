import { supabase } from '@/lib/supabase';
import type { PrintType, PrintJobStatus, PaymentStatus } from '@/types';
import { PRICING } from '@/types';

const EDGE_FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/print-bridge`;

const headers = {
  Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
};

export interface CreatePrintJobParams {
  fileName: string;
  filePath: string;
  copies: number;
  printType: PrintType;
  pageCount: number;
  totalPages: number;
  amount: number;
}

export interface PrintJobRow {
  id: string;
  file_name: string | null;
  file_path: string | null;
  copies: number;
  colour: boolean;
  page_count: number | null;
  total_pages: number | null;
  total_amount: number;
  payment_status: PaymentStatus;
  print_status: PrintJobStatus;
  status: string;
  bridge_error: string | null;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  created_at: string;
  updated_at: string;
}

export async function createPrintJob(params: CreatePrintJobParams): Promise<string | null> {
  const unitPrice = PRICING[params.printType].perPage;

  const { data, error } = await supabase
    .from('print_jobs')
    .insert({
      file_name: params.fileName,
      file_path: params.filePath,
      copies: params.copies,
      colour: params.printType === 'colour',
      unit_price: unitPrice,
      total_amount: params.amount,
      page_count: params.pageCount,
      total_pages: params.totalPages,
      payment_status: 'pending',
      print_status: 'queued',
      status: 'pending',
    })
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('Failed to create print job:', error.message);
    return null;
  }

  return data?.id ?? null;
}

export async function markJobPaid(jobId: string, amount: number): Promise<boolean> {
  // NOTE: In the Razorpay flow, payment is verified server-side by the edge function
  // via /verify-payment. This function is kept for backward compatibility but should
  // not be used when Razorpay checkout is active.
  const { error: jobError } = await supabase
    .from('print_jobs')
    .update({
      payment_status: 'paid',
      print_status: 'paid',
      status: 'paid',
    })
    .eq('id', jobId);

  if (jobError) {
    console.error('Failed to mark job as paid:', jobError.message);
    return false;
  }

  const { error: txnError } = await supabase
    .from('transactions')
    .insert({
      print_job_id: jobId,
      amount,
      method: 'upi',
      status: 'success',
    });

  if (txnError) {
    console.error('Failed to record transaction:', txnError.message);
  }

  return true;
}

export interface BridgePrintResponse {
  success: boolean;
  jobId: string;
  status: string;
  error?: string;
  paymentStatus?: string;
}

export async function sendToBridge(jobId: string): Promise<BridgePrintResponse> {
  const response = await fetch(`${EDGE_FUNCTION_URL}/jobs/${jobId}/print`, {
    method: 'POST',
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    return {
      success: false,
      jobId,
      status: 'FAILED',
      error: data.error || `Request failed (${response.status})`,
      paymentStatus: data.paymentStatus,
    };
  }

  return {
    success: true,
    jobId,
    status: data.status || 'PREPARING',
  };
}

export async function retryPrint(jobId: string): Promise<BridgePrintResponse> {
  await supabase
    .from('print_jobs')
    .update({ print_status: 'preparing', status: 'preparing', bridge_error: null })
    .eq('id', jobId);

  return sendToBridge(jobId);
}

export async function getJobStatus(jobId: string): Promise<PrintJobRow | null> {
  const response = await fetch(`${EDGE_FUNCTION_URL}/jobs/${jobId}`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    console.error('Failed to fetch job status:', response.status);
    return null;
  }

  const data = await response.json();
  if (!data.success) {
    return null;
  }

  return {
    id: data.jobId,
    file_name: data.fileName,
    file_path: data.filePath,
    copies: data.copies,
    colour: data.colour,
    page_count: data.pageCount,
    total_pages: data.totalPages,
    total_amount: data.totalAmount,
    payment_status: data.paymentStatus,
    print_status: data.printStatus,
    status: data.status,
    bridge_error: data.bridgeError,
    razorpay_order_id: data.razorpayOrderId,
    razorpay_payment_id: data.razorpayPaymentId,
    created_at: data.createdAt,
    updated_at: data.updatedAt,
  };
}

export async function getDocumentUrl(filePath: string): Promise<string | null> {
  const { data } = await supabase.storage
    .from('documents')
    .createSignedUrl(filePath, 3600);

  return data?.signedUrl ?? null;
}
