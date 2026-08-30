import { useRef, useState } from 'react';
import { FileText, UploadCloud, X } from 'lucide-react';
import type { UploadedDocument } from '@/types';
import { processPdf } from '@/utils/pdfUtils';
import { formatBytes } from '@/utils/pricing';
import { useLanguage } from '@/LanguageContext';

export function DocumentUpload({
  onUploaded,
  onCancel,
}: {
  onUploaded: (doc: UploadedDocument) => void;
  onCancel: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { t } = useLanguage();

  const handleFile = async (file: File | undefined) => {
    if (!file) {
      setError('No file selected. Please choose a PDF file.');
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF files are accepted. Please select a .pdf file.');
      return;
    }

    setError('');
    setLoading(true);
    setProgress(0);

    const progressInterval = setInterval(() => {
      setProgress((p) => Math.min(p + Math.random() * 20, 92));
    }, 200);

    try {
      const doc = await processPdf(file);
      clearInterval(progressInterval);
      setProgress(100);
      await new Promise((r) => setTimeout(r, 300));
      setLoading(false);
      onUploaded(doc);
    } catch {
      clearInterval(progressInterval);
      setLoading(false);
      setError(t.uploading);
    }
  };

  return (
    <div className="w-full max-w-2xl text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1c67bb]">{t.step1of4}</p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#112f53] sm:text-4xl">{t.uploadYourDocument}</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#71859a]">{t.selectPdfDevice}</p>

      {error && (
        <div className="mx-auto mt-5 flex max-w-md items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          <X size={18} /> {error}
        </div>
      )}

      <div
        onClick={() => !loading && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files?.[0]; handleFile(f); }}
        className={`mx-auto mt-8 flex max-w-md cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 transition ${dragging ? 'border-[#1764bd] bg-[#eff6ff]' : 'border-[#c5d5e6] bg-white hover:border-[#91bde9]'} ${loading ? 'pointer-events-none' : ''}`}
      >
        {loading ? (
          <>
            <div className="h-3 w-48 overflow-hidden rounded-full bg-[#dbe5ee]">
              <div className="h-full rounded-full bg-[#1764bd] transition-all duration-200" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-4 text-sm font-bold text-[#1764bd]">{t.uploading} {Math.round(progress)}%</p>
          </>
        ) : (
          <>
            <UploadCloud size={44} className="text-[#1764bd]" />
            <p className="mt-4 text-base font-bold text-[#173a63]">{t.tapSelectPdf}</p>
            <p className="mt-1 text-xs text-[#8192a4]">{t.dragDrop}</p>
            <p className="mt-3 text-[11px] font-semibold text-[#a0b3c5]">{t.pdfOnly}</p>
          </>
        )}
      </div>
      <input ref={inputRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />

      <button onClick={onCancel} className="mt-6 rounded-xl border border-[#a9bed2] bg-white px-6 py-3.5 text-sm font-extrabold text-[#1764bd] transition hover:bg-[#edf5fd]">
        Cancel
      </button>
    </div>
  );
}
