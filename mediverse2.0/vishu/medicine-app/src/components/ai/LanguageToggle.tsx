import { useLanguage } from '../../hooks/useLanguage'
import { Globe } from 'lucide-react'

export function LanguageToggle({ className }: { className?: string }) {
  const { lang, toggleLang } = useLanguage()
  return (
    <button
      onClick={toggleLang}
      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 hover:border-white/25 transition-all ${className ?? ''}`}
    >
      <Globe className="w-4 h-4" />
      {lang === 'en' ? 'தமிழ்' : 'English'}
    </button>
  )
}
