import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Loader2, Printer, RotateCw } from 'lucide-react';
import type { PrintJob } from '@/types';
import { getJobStatus, retryPrint, type PrintJobRow } from '@/services/printJobService';
import { getPrintTypeLabel } from '@/utils/pricing';
import { useLanguage } from '@/LanguageContext';

type DisplayState = 'preparing' | 'sending' | 'printing' | 'completed' | 'failed';

const PROGRESS_MAP: Record<DisplayState, number> = {
  preparing: 30,
  sending: 50,
  printing: 75,
  completed: 100,
  failed: 0,
};

const STATUS_LABEL: Record<DisplayState, string> = {
  preparing: 'Preparing your document...', sending: 'Sending to printer...', printing: 'Printing... Please wait...', completed: 'Print complete', failed: 'Printer connection error',
};

const TIMEOUT_MS = 30000;

export function PrintingScreen({
  job,
  jobId,
  onComplete,
}: {
  job: PrintJob;
  jobId: string | null;
  onComplete: () => void;
}) {
  const [state, setState] = useState<DisplayState>('preparing');
  const [progress, setProgress] = useState(0);
  const [bridgeError, setBridgeError] = useState<string | null>(null);
  const [jobRow, setJobRow] = useState<PrintJobRow | null>(null);
  const [retrying, setRetrying] = useState(false);
  const { t } = useLanguage();
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedRef = useRef(false);
  const startTimeRef = useRef<number>(0);

  const clearTimers = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (progressRef.current) clearInterval(progressRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  };

  useEffect(() => {
    if (!jobId) {
      simulateProgress();
      return;
    }

    let cancelled = false;
    startTimeRef.current = Date.now();

    const poll = async () => {
      if (cancelled) return;
      const row = await getJobStatus(jobId);
      if (cancelled || !row) return;

      setJobRow(row);

      if (row.print_status === 'preparing') {
        setState('preparing');
        setProgress(30);
      } else if (row.print_status === 'sending') {
        setState('sending');
        setProgress(50);
      } else if (row.print_status === 'printing') {
        setState('printing');
        setProgress(75);
      } else if (row.print_status === 'completed') {
        setState('completed');
        setProgress(100);
        clearTimers();
        if (!completedRef.current) {
          completedRef.current = true;
          setTimeout(onComplete, 1500);
        }
      } else if (row.print_status === 'failed') {
        setState('failed');
        setBridgeError(row.bridge_error || 'The printer encountered an error.');
        clearTimers();
      }
    };

    pollRef.current = setInterval(poll, 2000);
    poll();

    // Smooth progress animation toward the target for the current state
    progressRef.current = setInterval(() => {
      setProgress((p) => {
        const target = PROGRESS_MAP[state];
        if (p < target) return Math.min(p + 1, target);
        return p;
      });
    }, 80);

    // 30-second timeout: if we haven't reached 'printing' yet, show error
    timeoutRef.current = setTimeout(() => {
      if (cancelled) return;
      setState((s) => {
        if (s === 'preparing' || s === 'sending') {
          setBridgeError('The printer did not respond within 30 seconds. Please check the printer connection and try again.');
          clearTimers();
          return 'failed';
        }
        return s;
      });
    }, TIMEOUT_MS);

    return () => {
      cancelled = true;
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId, onComplete]);

  const simulateProgress = () => {
    const steps: Array<{ state: DisplayState; progress: number; delay: number }> = [
      { state: 'preparing', progress: 30, delay: 1000 },
      { state: 'sending', progress: 50, delay: 1000 },
      { state: 'printing', progress: 75, delay: 1000 },
      { state: 'completed', progress: 100, delay: 1000 },
    ];

    let i = 0;
    const advance = () => {
      if (i >= steps.length) return;
      const step = steps[i];
      setState(step.state);
      setProgress(step.progress);
      i++;
      if (step.state === 'completed') {
        setTimeout(onComplete, 1500);
      } else {
        setTimeout(advance, step.delay);
      }
    };
    advance();
  };

  const handleRetry = async () => {
    if (!jobId) {
      simulateProgress();
      return;
    }
    setRetrying(true);
    setBridgeError(null);
    completedRef.current = false;
    setState('preparing');
    setProgress(0);
    startTimeRef.current = Date.now();

    await retryPrint(jobId);

    let cancelled = false;

    const poll = async () => {
      if (cancelled) return;
      const row = await getJobStatus(jobId);
      if (cancelled || !row) return;

      setJobRow(row);

      if (row.print_status === 'preparing') {
        setState('preparing');
        setProgress(30);
      } else if (row.print_status === 'sending') {
        setState('sending');
        setProgress(50);
      } else if (row.print_status === 'printing') {
        setState('printing');
        setProgress(75);
      } else if (row.print_status === 'completed') {
        setState('completed');
        setProgress(100);
        clearTimers();
        if (!completedRef.current) {
          completedRef.current = true;
          setTimeout(onComplete, 1500);
        }
      } else if (row.print_status === 'failed') {
        setState('failed');
        setBridgeError(row.bridge_error || 'The printer encountered an error.');
        clearTimers();
      }
    };

    pollRef.current = setInterval(poll, 2000);
    poll();

    progressRef.current = setInterval(() => {
      setProgress((p) => {
        const target = PROGRESS_MAP[state];
        if (p < target) return Math.min(p + 1, target);
        return p;
      });
    }, 80);

    timeoutRef.current = setTimeout(() => {
      if (cancelled) return;
      setState((s) => {
        if (s === 'preparing' || s === 'sending') {
          setBridgeError('The printer did not respond within 30 seconds. Please check the printer connection and try again.');
          clearTimers();
          return 'failed';
        }
        return s;
      });
    }, TIMEOUT_MS);

    setRetrying(false);

    return () => {
      cancelled = true;
      clearTimers();
    };
  };

  if (state === 'failed') {
    return (
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full bg-red-50 text-red-500">
          <AlertCircle size={48} />
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-[#112f53] sm:text-4xl">{t.printerConnectionError}</h2>
        <p className="mt-2 text-sm font-semibold text-red-500">{t.printerConnectionError}</p>
        {bridgeError && (
          <p className="mx-auto mt-3 max-w-sm rounded-xl bg-red-50 p-3 text-xs text-red-600">{bridgeError}</p>
        )}
        <button
          onClick={handleRetry}
          disabled={retrying}
          className="mx-auto mt-8 flex items-center justify-center gap-2 rounded-xl bg-[#1764bd] px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#1764bd]/20 transition hover:-translate-y-0.5 hover:bg-[#12549f] disabled:opacity-60"
        >
          {retrying ? <><Loader2 size={17} className="animate-spin" /> Retrying...</> : <><RotateCw size={17} /> Retry Print</>}
        </button>
        <button onClick={onComplete} className="mt-4 block mx-auto text-sm font-bold text-[#6e8297] transition hover:text-[#1764bd]">
          Return to home
        </button>
      </div>
    );
  }

  if (state === 'completed') {
    return (
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full bg-[#31a354] text-white shadow-lg shadow-[#31a354]/25">
          <Check size={56} strokeWidth={2.5} />
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-[#112f53] sm:text-4xl">{t.printComplete}</h2>
        <p className="mt-2 text-sm font-semibold text-[#299b51]">{t.collectDocument}</p>
      </div>
    );
  }

  const message = STATUS_LABEL[state];

  return (
    <div className="w-full max-w-md text-center">
      <div className="mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full bg-[#e8f5ec] text-[#299b51]">
        {state === 'printing' ? <Printer size={48} /> : <Loader2 size={48} className="animate-spin" />}
      </div>
      <h2 className="text-3xl font-extrabold tracking-tight text-[#112f53] sm:text-4xl">
        {state === 'preparing' ? t.preparingDocument : state === 'sending' ? t.sendingToPrinter : t.printingDocument}
      </h2>
      <p className="mt-2 text-sm font-semibold text-[#299b51]">{t.paymentSuccessful}</p>

      <div className="mx-auto mt-6 max-w-md">
        <div className="mb-2 flex justify-between text-sm font-bold text-[#536d87]">
          <span>{message}</span>
          <span>{progress}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-[#dbe5ee]">
          <div className="h-full rounded-full bg-[#1764bd] transition-all duration-200" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-md rounded-xl border border-[#dce5ee] bg-white p-4 text-left shadow-sm">
        <div className="space-y-1.5 text-sm">
          <Row label={t.document} value={job.document.name} />
          <Row label={t.copies} value={`${job.copies}`} />
          <Row label={t.pages} value={`${job.document.pages}`} />
          <Row label={t.printType} value={job.printType === 'bw' ? t.blackWhite : t.colour} />
          {jobRow && <Row label={t.jobStatus} value={jobRow.print_status.toUpperCase()} />}
        </div>
      </div>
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
