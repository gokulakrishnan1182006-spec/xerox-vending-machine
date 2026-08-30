import { useLanguage } from '@/LanguageContext';
export function Header({ onChangeLanguage }: { onChangeLanguage: () => void }) {
  const { t } = useLanguage();
  return <header className="flex items-center justify-between border-b border-[#d6e0eb] bg-white px-5 py-3 sm:px-8">
    <div className="flex items-center"><img src="/logo.png" alt="TapGo" className="h-12 w-auto object-contain sm:h-14" /></div>
    <button onClick={onChangeLanguage} className="flex items-center gap-2 rounded-xl border border-[#d6e0eb] bg-white px-4 py-2 text-sm font-semibold text-[#142b49] transition hover:bg-[#eef5fb]"><span>文A</span><span>{t.language}</span></button>
  </header>;
}
