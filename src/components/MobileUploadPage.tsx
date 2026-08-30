import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Loader2,
  Printer,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  getUploadSession,
  isPdfFile,
  MAX_FILE_SIZE,
  uploadSessionFile,
  type UploadSession,
} from '@/lib/supabase';
import { formatBytes } from '@/utils/pricing';

type UploadState = 'loading' | 'idle' | 'uploading' | 'success' | 'error';

export default function MobileUploadPage({ sessionId }: { sessionId: string }) {
  const [session, setSession] = useState<UploadSession | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>('loading');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getUploadSession(sessionId).then((s) => {
      if (!s) {
        setError('Invalid or expired upload session. Please generate a new QR code on the machine.');
        setUploadState('error');
        return;
      }
      if (new Date(s.expires_at).getTime() < Date.now()) {
        setError('This upload session has expired. Please generate a new QR code on the machine.');
        setUploadState('error');
        return;
      }
      if (s.status === 'uploaded') {
        setSession(s);
        setUploadState('success');
        return;
      }
      if (s.status === 'cancelled') {
        setError('This upload session was cancelled on the machine.');
        setUploadState('error');
        return;
      }
      setSession(s);
      setUploadState('idle');
    });
  }, [sessionId]);

  const handleFileSelect = (file: File) => {
    if (!isPdfFile(file)) {
      setError('PDF files only. Please select a .pdf file.');
      setUploadState('error');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('File too large. Maximum size is 20 MB.');
      setUploadState('error');
      return;
    }
    setError('');
    setSelectedFile(file);
    setUploadState('idle');
  };

  const handleUpload = useCallback(async () => {
    if (!selectedFile) return;

    setUploadState('uploading');
    setProgress(0);

    const interval = setInterval(() => {
      setProgress((p) => Math.min(p + Math.random() * 18, 92));
    }, 250);

    try {
      const updated = await uploadSessionFile(sessionId, selectedFile);
      clearInterval(interval);
      if (updated) {
        setProgress(100);
        setSession(updated);
        setUploadState('success');
      } else {
        setUploadState('error');
        setError('Upload failed. Please try again.');
      }
    } catch {
      clearInterval(interval);
      setUploadState('error');
      setError('Upload failed. Please try again.');
    }
  }, [sessionId, selectedFile]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  if (uploadState === 'loading') {
    return (
      <Shell>
        <div className="grid place-items-center py-10">
          <Loader2 size={40} className="animate-spin text-[#1764bd]" />
          <p className="mt-4 text-sm font-semibold text-[#6e8297]">Connecting to upload session...</p>
        </div>
      </Shell>
    );
  }

  if (uploadState === 'error') {
    return (
      <Shell>
        <div className="text-center">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-red-50 text-red-500">
            <X size={36} />
          </div>
          <h2 className="text-xl font-extrabold text-[#112f53]">Upload problem</h2>
          <p className="mt-2 text-sm text-[#6e8297]">{error}</p>
        </div>
      </Shell>
    );
  }

  if (uploadState === 'success' && session) {
    return (
      <Shell>
        <div className="text-center">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-green-50 text-green-600">
            <CheckCircle2 size={40} />
          </div>
          <h2 className="text-xl font-extrabold text-[#112f53]">Document uploaded</h2>
          <p className="mt-1 text-sm text-[#6e8297]">Your document has been sent to the Xerox Vending Machine.</p>
          <div className="mt-6 rounded-2xl border border-[#dce5ee] bg-white p-4 text-left">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#eef5fd] text-[#1764bd]">
                <FileText size={22} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#173a63]">{session.file_name}</p>
                <p className="text-xs text-[#8192a4]">{formatBytes(session.file_size ?? 0)}</p>
              </div>
            </div>
          </div>
          <p className="mt-5 text-xs font-semibold text-[#8192a4]">You can now return to the machine.</p>
        </div>
      </Shell>
    );
  }

  if (uploadState === 'uploading') {
    return (
      <Shell>
        <div className="text-center">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-[#eef5fd] text-[#1764bd]">
            <Loader2 size={36} className="animate-spin" />
          </div>
          <h2 className="text-xl font-extrabold text-[#112f53]">Uploading...</h2>
          <p className="mt-2 text-sm text-[#6e8297]">Please keep this page open.</p>
          <div className="mx-auto mt-6 max-w-xs">
            <div className="h-3 overflow-hidden rounded-full bg-[#dbe5ee]">
              <div className="h-full rounded-full bg-[#1764bd] transition-all duration-200" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-2 text-xs font-bold text-[#5f7690]">{Math.round(progress)}%</p>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="text-center">
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#eef5fd] text-[#1764bd]">
          <UploadCloud size={34} />
        </div>
        <h2 className="text-xl font-extrabold text-[#112f53]">Upload your document</h2>
        <p className="mt-2 text-sm text-[#6e8297]">Select a PDF file from your phone to send to the Xerox Vending Machine.</p>

        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`mx-auto mt-6 flex max-w-sm cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 transition ${dragging ? 'border-[#1764bd] bg-[#eff6ff]' : 'border-[#c5d5e6] bg-white'}`}
        >
          <UploadCloud size={40} className="text-[#1764bd]" />
          <p className="mt-3 text-sm font-bold text-[#173a63]">Choose PDF</p>
          <p className="mt-1 text-xs text-[#8192a4]">or drag and drop here</p>
          <p className="mt-3 text-[11px] font-semibold text-[#a0b3c5]">PDF only · max 20 MB</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); }}
        />

        {selectedFile && (
          <div className="mx-auto mt-4 max-w-sm rounded-2xl border border-[#dce5ee] bg-white p-4 text-left">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#eef5fd] text-[#1764bd]">
                <FileText size={22} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#173a63]">{selectedFile.name}</p>
                <p className="text-xs text-[#8192a4]">{formatBytes(selectedFile.size)}</p>
              </div>
            </div>
          </div>
        )}

        <button
          onClick={handleUpload}
          disabled={!selectedFile}
          className="mx-auto mt-6 flex items-center justify-center gap-2 rounded-xl bg-[#1764bd] px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#1764bd]/20 transition hover:bg-[#12549f] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <UploadCloud size={17} /> Upload document
        </button>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#dce6f0] px-4 py-6 text-[#142b49]">
      <div className="mx-auto max-w-md">
        <div className="mb-5 flex items-center gap-2 text-[#1764bd]">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-[#123665] text-white">
            <Printer size={16} strokeWidth={2.4} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#1c5fb5]">Xerox</p>
            <p className="text-xs font-extrabold tracking-tight text-[#112f53]">Document Upload</p>
          </div>
        </div>
        <div className="rounded-3xl border border-white/70 bg-[#f7f9fc] p-6 shadow-[0_18px_50px_rgba(24,51,81,0.15)]">
          {children}
        </div>
      </div>
    </main>
  );
}
