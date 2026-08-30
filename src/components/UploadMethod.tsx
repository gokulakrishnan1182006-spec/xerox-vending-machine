import { Smartphone, Usb } from 'lucide-react';
import { useLanguage } from '@/LanguageContext';
export function UploadMethod({ onQr, onUsb }: { onQr: () => void; onUsb: () => void }) {
  const { t } = useLanguage();
  return <div className="w-full max-w-2xl text-center">
    <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1c67bb]">{t.step1of4}</p>
    <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#112f53] sm:text-4xl">{t.uploadDocument}</h2>
    <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#71859a]">{t.selectUploadMethod}</p>
    <div className="mx-auto mt-8 grid max-w-xl gap-4 sm:grid-cols-2">
      <button onClick={onQr} className="group rounded-2xl border border-[#1764bd] bg-[#1764bd] p-6 text-left text-white shadow-lg shadow-[#1764bd]/20 transition duration-200 hover:-translate-y-1 hover:shadow-xl">
        <span className="mb-5 grid h-14 w-14 place-items-center rounded-xl bg-white/15"><Smartphone size={30} /></span>
        <span className="block text-lg font-extrabold">{t.uploadWithPhone}</span><span className="mt-1 block text-xs text-white/70">{t.scanQrToUpload}</span>
      </button>
      <button onClick={onUsb} className="group rounded-2xl border border-[#d5e0eb] bg-white p-6 text-left text-[#173a63] transition duration-200 hover:-translate-y-1 hover:border-[#91bde9] hover:shadow-xl">
        <span className="mb-5 grid h-14 w-14 place-items-center rounded-xl bg-[#edf5fd] text-[#1764bd]"><Usb size={30} /></span>
        <span className="block text-lg font-extrabold">{t.usbMachine}</span><span className="mt-1 block text-xs text-[#8596a8]">{t.selectPdfUsb}</span>
      </button>
    </div>
  </div>;
}
