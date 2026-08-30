import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Loader2, RefreshCw, X } from 'lucide-react';
import { useLanguage } from '@/LanguageContext';
import {
  cancelUploadSession,
  getUploadSession,
  getMobileUploadUrl,
  type UploadSession,
} from '@/lib/supabase';

export function QrUploadScreen({
  session,
  onReceived,
  onCancel,
  onRegenerate,
}: {
  session: UploadSession;
  onReceived: (session: UploadSession) => void;
  onCancel: () => void;
  onRegenerate: () => void;
}) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [expired, setExpired] = useState(false);
  const [countdown, setCountdown] = useState(300);
  const { t } = useLanguage();
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const url = getMobileUploadUrl(session.id);
    QRCode.toDataURL(url, { width: 320, margin: 2, color: { dark: '#112f53', light: '#ffffff' } })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [session.id]);

  useEffect(() => {
    const expiresAt = new Date(session.expires_at).getTime();
    const tick = () => {
      const remaining = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setCountdown(remaining);
      if (remaining <= 0) {
        setExpired(true);
        if (pollRef.current) clearInterval(pollRef.current);
      }
    };
    tick();
    const countdownTimer = setInterval(tick, 1000);
    return () => clearInterval(countdownTimer);
  }, [session.expires_at]);

  useEffect(() => {
    if (expired) return;
    pollRef.current = setInterval(async () => {
      const s = await getUploadSession(session.id);
      if (s && s.status === 'uploaded') {
        if (pollRef.current) clearInterval(pollRef.current);
        onReceived(s);
      }
    }, 2000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [session.id, expired, onReceived]);

  const handleCancel = async () => {
    await cancelUploadSession(session.id);
    onCancel();
  };

  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;

  if (expired) {
    return (
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full bg-red-50 text-red-500">
          <X size={48} />
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-[#112f53] sm:text-4xl">{t.sessionExpired}</h2>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#71859a]">{t.sessionExpiredText}</p>
        <div className="mt-8 flex justify-center gap-3">
          <button onClick={onRegenerate} className="flex items-center justify-center gap-2 rounded-xl bg-[#1764bd] px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#1764bd]/20 transition hover:-translate-y-0.5 hover:bg-[#12549f]">
            <RefreshCw size={17} /> {t.generateNewQr}
          </button>
          <button onClick={handleCancel} className="rounded-xl border border-[#a9bed2] bg-white px-6 py-3.5 text-sm font-extrabold text-[#1764bd] transition hover:bg-[#edf5fd]">
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md text-center">
      <h2 className="text-3xl font-extrabold tracking-tight text-[#112f53] sm:text-4xl">{t.uploadWithPhone}</h2>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#71859a]">{t.scanQrToUpload}.</p>

      <div className="mx-auto mt-8 rounded-3xl border border-[#d6e1ec] bg-white p-5 shadow-lg">
        <div className="grid place-items-center">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="QR code for document upload" className="h-64 w-64" />
          ) : (
            <div className="grid h-64 w-64 place-items-center text-[#a0b3c5]">
              <Loader2 size={48} className="animate-spin" />
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-center gap-2 text-sm font-semibold text-[#6e8297]">
        <Loader2 size={16} className="animate-spin text-[#1764bd]" />
        {t.waitingDocument}
      </div>

      <p className="mt-2 text-xs font-bold text-[#a0b3c5]">
        {t.sessionExpiresIn}: {minutes}:{seconds.toString().padStart(2, '0')}
      </p>

      <button onClick={handleCancel} className="mt-6 rounded-xl border border-[#a9bed2] bg-white px-6 py-3.5 text-sm font-extrabold text-[#1764bd] transition hover:bg-[#edf5fd]">
        Cancel
      </button>
    </div>
  );
}
