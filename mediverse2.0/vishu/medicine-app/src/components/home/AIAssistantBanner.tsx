import { useState } from 'react'
import { motion } from 'framer-motion'
import { BrainCircuit, Send, Sparkles } from 'lucide-react'
import { useUIStore } from '../../store/uiStore'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'

export function AIAssistantBanner() {
  const { setChatOpen } = useUIStore()
  const { t, lang } = useLanguage()
  const [input, setInput] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setChatOpen(true)
  }

  return (
    <section className="mb-12">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden bg-gradient-to-br from-indigo-950/60 via-slate-900/80 to-primary/10 border border-primary/20 rounded-3xl p-8 md:p-12"
      >
        {/* Background glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl" />

        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
          {/* Icon */}
          <div className="flex-shrink-0">
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ repeat: Infinity, duration: 4 }}
              className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-indigo-500 flex items-center justify-center shadow-lg shadow-primary/30"
            >
              <BrainCircuit className="w-10 h-10 text-white" />
            </motion.div>
          </div>

          {/* Content */}
          <div className="flex-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">AI-Powered</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white font-display mb-2">
              {t('ai.title')}
            </h2>
            <p className="text-slate-400 text-sm mb-1">{t('ai.subtitle')}</p>
            {lang === 'en' && (
              <p className="text-primary-400/60 text-sm font-tamil">மருந்துகள் பற்றி எதையும் கேளுங்கள்</p>
            )}
          </div>

          {/* Input form */}
          <div className="w-full md:w-auto md:min-w-[320px]">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder={t('ai.placeholder')}
                className="flex-1 bg-slate-800/60 border border-white/15 text-white placeholder:text-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30"
                onFocus={() => setChatOpen(true)}
              />
              <Button type="submit" variant="primary" size="md">
                <Send className="w-4 h-4" />
              </Button>
            </form>
            <p className="text-xs text-slate-600 mt-2 text-center">{t('ai.disclaimer')}</p>
          </div>
        </div>
      </motion.div>
    </section>
  )
}
