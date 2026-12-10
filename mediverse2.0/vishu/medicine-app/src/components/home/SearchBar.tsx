import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, Mic, Clock, Pill } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSearch } from '../../hooks/useSearch'
import { useVoice } from '../../hooks/useVoice'
import { useLanguage } from '../../hooks/useLanguage'
import { cn, getMedicineTypeIcon } from '../../lib/utils'

export function SearchBar({ className }: { className?: string }) {
  const navigate = useNavigate()
  const { query, results, isLoading, isOpen, setIsOpen, handleChange, clear } = useSearch()
  const { isListening, startListening } = useVoice()
  const { t, lang } = useLanguage()
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [focusedIndex, setFocusedIndex] = useState(-1)
  const [recentSearches] = useState<string[]>(['Paracetamol', 'Vitamin D3', 'Cetirizine'])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setIsOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [setIsOpen])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setFocusedIndex(i => Math.min(i + 1, results.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setFocusedIndex(i => Math.max(i - 1, -1)) }
    if (e.key === 'Enter') {
      if (focusedIndex >= 0 && results[focusedIndex]) navigate(`/medicine/${results[focusedIndex].slug}`)
      else if (query) navigate(`/search?q=${encodeURIComponent(query)}`)
      setIsOpen(false)
    }
    if (e.key === 'Escape') { setIsOpen(false); inputRef.current?.blur() }
  }

  const handleVoice = () => {
    startListening(lang, (text) => {
      handleChange(text)
      inputRef.current?.focus()
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query) navigate(`/search?q=${encodeURIComponent(query)}`)
    setIsOpen(false)
  }

  const showResults = isOpen && (results.length > 0 || (!query && recentSearches.length > 0) || (query && !isLoading && results.length === 0))

  return (
    <div ref={containerRef} className={cn('relative w-full max-w-2xl mx-auto', className)}>
      <form onSubmit={handleSubmit}>
        <div className="relative flex items-center">
          <Search className="absolute left-5 w-5 h-5 text-slate-400 pointer-events-none" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => handleChange(e.target.value)}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={t('search.placeholder')}
            className="w-full bg-slate-900/80 backdrop-blur-md border border-white/20 text-white placeholder:text-slate-500 rounded-2xl pl-14 pr-28 py-4 text-base focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all"
          />
          <div className="absolute right-4 flex items-center gap-2">
            {isLoading && <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />}
            {query && !isLoading && (
              <button type="button" onClick={clear} className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleVoice}
              className={cn('p-2 rounded-xl transition-all', isListening ? 'bg-red-500 text-white animate-pulse' : 'text-slate-400 hover:text-primary-400 hover:bg-primary/10')}
            >
              <Mic className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>

      <AnimatePresence>
        {showResults && (
          <motion.div
            initial={{ opacity: 0, y: -8, scaleY: 0.95 }}
            animate={{ opacity: 1, y: 0, scaleY: 1 }}
            exit={{ opacity: 0, y: -8, scaleY: 0.95 }}
            transition={{ duration: 0.15 }}
            origin="top"
            className="absolute top-full mt-2 w-full bg-slate-900 border border-white/15 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden z-50 max-h-96 overflow-y-auto"
          >
            {!query && recentSearches.length > 0 && (
              <div className="p-3">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2 mb-2">{t('search.recent')}</p>
                {recentSearches.map((term, i) => (
                  <button
                    key={i}
                    onClick={() => { handleChange(term); inputRef.current?.focus() }}
                    className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl hover:bg-white/5 text-left"
                  >
                    <Clock className="w-4 h-4 text-slate-500" />
                    <span className="text-sm text-slate-300">{term}</span>
                  </button>
                ))}
              </div>
            )}

            {query && results.length === 0 && !isLoading && (
              <div className="p-6 text-center text-slate-500 text-sm">{t('search.no_results')}</div>
            )}

            {results.length > 0 && (
              <div className="p-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 py-1 mb-1">{t('search.suggestions')}</p>
                {results.map((medicine, i) => (
                  <button
                    key={medicine.id}
                    onClick={() => { navigate(`/medicine/${medicine.slug}`); clear(); setIsOpen(false) }}
                    className={cn(
                      'flex items-center gap-3 w-full px-3 py-3 rounded-xl hover:bg-white/5 text-left transition-colors',
                      focusedIndex === i && 'bg-white/10'
                    )}
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center flex-shrink-0 text-xl">
                      {getMedicineTypeIcon(medicine.medicine_type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate">{medicine.name}</p>
                      <p className="text-xs text-slate-500 truncate">{medicine.generic_name}</p>
                    </div>
                    {medicine.category && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary-400 border border-primary/20 flex-shrink-0">
                        {medicine.category.name}
                      </span>
                    )}
                  </button>
                ))}

                {query && (
                  <button
                    onClick={() => { navigate(`/search?q=${encodeURIComponent(query)}`); setIsOpen(false) }}
                    className="flex items-center gap-3 w-full px-3 py-3 rounded-xl hover:bg-white/5 text-left border-t border-white/5 mt-1 pt-3"
                  >
                    <Search className="w-4 h-4 text-primary-400" />
                    <span className="text-sm text-primary-400 font-medium">Search for "{query}"</span>
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
