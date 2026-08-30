import { useState } from 'react';
import { AlertCircle, Loader2, QrCode } from 'lucide-react';
import { formatRupees, getPrintTypeLabel } from '@/utils/pricing';
import type { PrintType } from '@/types';
import {
  createRazorpayOrder,
  openRazorpayCheckout,
  verifyRazorpayPayment,
} from '@/services/razorpayService';

export function PaymentScreen({
  amount,
  jobId,
  documentName,
  copies,
  totalPages,
  printType,
  onPaySuccess,
  onCancel,
}: {
  amount: number;
  jobId: string | null;
  documentName: string;
  copies: number;
  totalPages: number;
  printType: PrintType;
  onPaySuccess: (transactionId: string, razorpayPaymentId: string) => void;
  onCancel: () => void;
}) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePay = async () => {
    if (!jobId) {
      setError('No print job found. Please go back and try again.');
      return;
    }

    setProcessing(true);
    setError(null);

    // Step 1: Create a Razorpay order on the server (amount calculated server-side)
    const order = await createRazorpayOrder(jobId);
    if (!order) {
      setProcessing(false);
      setError('Could not start payment. Please try again.');
      return;
    }

    // Step 2: Open Razorpay Standard Checkout with the generated order_id
    try {
      openRazorpayCheckout({
      keyId: order.keyId,
      amount: order.amount,
      currency: order.currency,
      orderId: order.orderId,
      name: 'Xerox Vending Machine',
      description: 'Document Printing',
      onSuccess: async (response) => {
        // Step 3: Verify the payment signature on the server before proceeding
        const result = await verifyRazorpayPayment(
          jobId,
          response.razorpay_payment_id,
          response.razorpay_order_id,
          response.razorpay_signature
        );

        setProcessing(false);

        if (result?.success) {
          onPaySuccess(response.razorpay_payment_id, response.razorpay_order_id);
        } else {
          setError('Payment verification failed. Please try again.');
        }
      },
      onFailure: () => {
        setProcessing(false);
        setError('Payment failed. Please try again.');
      },
      onDismiss: () => {
        setProcessing(false);
        setError('Payment cancelled. Click Pay to try again.');
      },
      });
    } catch (checkoutError) {
      console.error('Unable to open Razorpay Checkout:', checkoutError);
      setProcessing(false);
      setError('Could not open Razorpay payment. Please refresh and try again.');
    }
  };

  return (
    <div className="w-full max-w-md text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1c67bb]">Step 4 of 4</p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#112f53] sm:text-4xl">Payment</h2>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#71859a]">Scan the QR code with any UPI app to pay.</p>

      <div className="mx-auto mt-8 flex max-w-sm flex-col items-center rounded-2xl border border-[#d6e1ec] bg-white p-6 shadow-sm">
        <div className="grid h-48 w-48 place-items-center border-8 border-[#173a63] bg-white">
          <QrCode size={150} strokeWidth={1.4} />
        </div>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.14em] text-[#8394a6]">Amount to pay</p>
        <strong className="mt-1 text-4xl text-[#173a63]">{formatRupees(amount)}</strong>
        <div className="mt-4 flex gap-4 text-xs font-bold text-[#5f7690]">
          <span>G Pay</span><span>PhonePe</span><span>Paytm</span>
        </div>
      </div>

      <div className="mx-auto mt-4 max-w-sm rounded-xl border border-[#dce5ee] bg-white p-4 text-left shadow-sm">
        <div className="space-y-1.5 text-sm">
          <Row label="Document" value={documentName} />
          <Row label="Copies" value={`${copies}`} />
          <Row label="Total pages" value={`${totalPages}`} />
          <Row label="Print type" value={getPrintTypeLabel(printType)} />
        </div>
      </div>

      {error && (
        <div className="mx-auto mt-4 flex max-w-sm items-center gap-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-600">
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <button
        onClick={handlePay}
        disabled={processing}
        className="mx-auto mt-8 flex items-center justify-center gap-2 rounded-xl bg-[#1764bd] px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#1764bd]/20 transition hover:-translate-y-0.5 hover:bg-[#12549f] disabled:opacity-60"
      >
        {processing ? <><Loader2 size={17} className="animate-spin" /> Creating secure payment...</> : <>Pay {formatRupees(amount)}</>}
      </button>

      <button onClick={onCancel} className="mt-4 block mx-auto text-sm font-bold text-[#6e8297] transition hover:text-[#1764bd]">
        Cancel
      </button>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="font-semibold text-[#6e8297]">{label}</span>
      <strong className="text-[#173a63]">{value}</strong>
    </div>
  );
}
