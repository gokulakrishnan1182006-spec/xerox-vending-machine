import type { PrintJob } from '@/types';

export type PrintStage = 'queued' | 'printing' | 'completed';

export interface PrintProgress {
  stage: PrintStage;
  message: string;
  percent: number;
}

const STAGES: { stage: PrintStage; message: string }[] = [
  { stage: 'queued', message: 'Preparing document' },
  { stage: 'queued', message: 'Sending to printer' },
  { stage: 'printing', message: 'Printing page 1...' },
  { stage: 'printing', message: 'Printing...' },
  { stage: 'printing', message: 'Finishing...' },
];

export async function print(
  job: PrintJob,
  onProgress: (progress: PrintProgress) => void
): Promise<PrintStage> {
  const totalPages = job.totalPages;
  const baseDuration = 5000;
  const perPageDuration = 300;
  const totalDuration = Math.min(Math.max(baseDuration, totalPages * perPageDuration), 8000);
  const steps = Math.max(totalPages * 2, 20);
  const stepDelay = totalDuration / steps;

  for (let i = 0; i <= steps; i++) {
    const percent = Math.round((i / steps) * 100);
    const stageIndex = Math.min(Math.floor((i / steps) * STAGES.length), STAGES.length - 1);
    const { stage, message } = STAGES[stageIndex];

    if (i === steps) {
      onProgress({ stage: 'completed', message: 'Printing complete', percent: 100 });
    } else {
      const pageNum = Math.min(Math.ceil((i / steps) * totalPages), totalPages);
      const msg = stage === 'printing' && i > steps * 0.15 && i < steps * 0.9
        ? `Printing page ${pageNum} of ${totalPages}...`
        : message;
      onProgress({ stage, message: msg, percent });
    }

    await new Promise((resolve) => setTimeout(resolve, stepDelay));
  }

  return 'completed';
}
