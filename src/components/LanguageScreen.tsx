import { Globe2 } from 'lucide-react';
import { useLanguage } from '@/LanguageContext';

export function LanguageScreen({ onSelect }: { onSelect: () => void }) {
  const { setLanguage } = useLanguage();
  const handleSelect = (language: 'en' | 'ta' | 'hi') => { setLanguage(language); onSelect(); };
  return (
    <main className="min-h-screen bg-[#dce6f0] px-4 py-5 text-[#142b49] sm:px-8 sm:py-8">
      <section className="mx-auto flex min-h-[calc(100vh-40px)] w-full max-w-[1180px] items-center justify-center overflow-hidden rounded-[28px] border border-white/70 bg-[#f7f9fc] shadow-[0_24px_70px_rgba(24,51,81,0.2)] sm:min-h-[calc(100vh-64px)]">
        <div className="w-full max-w-[720px] px-5 sm:px-10">
          <div className="rounded-[30px] border border-[#d6e0eb] bg-white p-8 shadow-xl sm:p-12">
            <div className="mb-7 flex justify-center"><img src="/logo.png" alt="TapGo" className="h-28 w-auto object-contain sm:h-32" /></div>
            <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-[#e4f0fd] text-[#1764bd]"><Globe2 size={34} /></div>
            <div className="text-center">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#1c67bb]">TAPGO</p>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#112f53] sm:text-5xl">Select Your Language</h1>
              <p className="mt-3 text-sm text-[#71859a]">உங்கள் மொழியைத் தேர்ந்தெடுக்கவும் · अपनी भाषा चुनें</p>
            </div>
            <div className="mt-9 grid gap-4 sm:grid-cols-3">
              {([['en','English'],['ta','தமிழ்'],['hi','हिन्दी']] as const).map(([code,label]) => (
                <button key={code} onClick={() => handleSelect(code)} className="min-h-16 rounded-2xl border border-[#d5e0eb] bg-white px-6 py-4 text-lg font-bold text-[#173a63] transition hover:-translate-y-0.5 hover:border-[#1764bd] hover:bg-[#edf5fd] hover:shadow-md">{label}</button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
