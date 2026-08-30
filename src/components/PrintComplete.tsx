import { Check, Home } from 'lucide-react';
import type { PrintJob } from '@/types';
import { formatRupees } from '@/utils/pricing';
import { useLanguage } from '@/LanguageContext';

export function PrintComplete({
  job,
  onNewPrint,
}: {
  job: PrintJob;
  onNewPrint: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="w-full max-w-md text-center">
      <div className="mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full bg-[#31a354] text-white shadow-lg shadow-[#31a354]/25">
        <Check size={56} strokeWidth={2.5} />
      </div>
      <h2 className="text-3xl font-extrabold tracking-tight text-[#112f53] sm:text-4xl">{t.printComplete}</h2>
      <p className="mt-2 text-sm font-semibold text-[#299b51]">{t.documentPrintedSuccessfully}</p>

      <div className="mx-auto mt-6 max-w-md rounded-2xl border border-[#dce5ee] bg-white p-5 text-left shadow-sm">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8394a6]">{t.receipt}</p>
        <div className="space-y-2">
          <Row label={t.transactionId} value={job.transactionId} />
          <Row label={t.document} value={job.document.name} />
          <Row label={t.copies} value={`${job.copies}`} />
          <Row label={t.totalPages} value={`${job.totalPages}`} />
          <Row label={t.printType} value={job.printType === 'bw' ? t.blackWhite : t.colour} />
          {job.razorpayPaymentId && <Row label="Razorpay Payment ID" value={job.razorpayPaymentId} />}
          <div className="border-t border-[#eef2f7] pt-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#6e8297]">{t.amountPaid}</span>
              <strong className="text-2xl text-[#173a63]">{formatRupees(job.amount)}</strong>
            </div>
          </div>
        </div>
      </div>

      <button onClick={onNewPrint} className="mx-auto mt-8 flex items-center justify-center gap-2 rounded-xl bg-[#1764bd] px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#1764bd]/20 transition hover:-translate-y-0.5 hover:bg-[#12549f]">
        <Home size={17} /> {t.newPrint}
      </button>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="font-semibold text-[#6e8297]">{label}</span>
      <strong className="text-[#173a63]">{value}</strong>
    </div>
  );
}
