export type MachineState =
  | 'IDLE'
  | 'DOCUMENT_SELECTED'
  | 'DOCUMENT_READY'
  | 'OPTIONS_SELECTED'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_SUCCESS'
  | 'PRINTING'
  | 'COMPLETED'
  | 'ERROR';

export type Screen =
  | 'welcome'
  | 'upload-method'
  | 'qr-upload'
  | 'usb-upload'
  | 'document-info'
  | 'copies'
  | 'options'
  | 'payment'
  | 'printing'
  | 'complete'
  | 'history';

export type PrintType = 'bw' | 'colour';

export type PaymentStatus = 'pending' | 'paid' | 'failed';

export type PrintJobStatus = 'queued' | 'paid' | 'preparing' | 'sending' | 'printing' | 'completed' | 'failed';

export interface UploadedDocument {
  file: File | null;
  name: string;
  size: number;
  pages: number;
  status: 'Ready to print' | 'Error';
  error?: string;
}

export interface PrintConfig {
  copies: number;
  printType: PrintType;
}

export interface Transaction {
  id: string;
  datetime: string;
  filename: string;
  pages: number;
  copies: number;
  printType: PrintType;
  totalPages: number;
  amount: number;
  status: 'completed' | 'failed';
}

export interface PrintJob {
  document: UploadedDocument;
  copies: number;
  printType: PrintType;
  totalPages: number;
  amount: number;
  transactionId: string;
  jobId?: string;
  filePath?: string | null;
  razorpayPaymentId?: string;
  razorpayOrderId?: string;
}

export interface PrintJobRecord {
  jobId: string;
  documentUrl: string;
  fileName: string;
  copies: number;
  printType: PrintType;
  totalPages: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  printStatus: PrintJobStatus;
}

export const PRICING: Record<PrintType, { perPage: number; label: string }> = {
  bw: { perPage: 5, label: 'Black & White' },
  colour: { perPage: 10, label: 'Colour' },
};
