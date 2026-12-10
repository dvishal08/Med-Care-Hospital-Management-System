import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BrainCircuit, X, Send, Mic, Globe, AlertTriangle, ChevronDown } from 'lucide-react'
import { useUIStore } from '../../store/uiStore'
import { useLanguage } from '../../hooks/useLanguage'
import { useVoice } from '../../hooks/useVoice'
import { chatWithAssistant } from '../../services/aiService'
import type { Medicine } from '../../types/medicine'
import { cn } from '../../lib/utils'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface AIChatbotProps {
  medicine?: Medicine | null
}

export function AIChatbot({ medicine }: AIChatbotProps) {
  const { isChatOpen, setChatOpen, lang } = useUIStore()
  const { t, toggleLang } = useLanguage()
  const { isListening, startListening } = useVoice()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isThinking])

  useEffect(() => {
    if (isChatOpen) { setTimeout(() => inputRef.current?.focus(), 100) }
  }, [isChatOpen])

  const suggestedQuestions = [
    t('ai.suggested_q1'),
    t('ai.suggested_q2'),
    t('ai.suggested_q3'),
    t('ai.suggested_q4'),
  ]

  const sendMessage = async (content: string) => {
    if (!content.trim() || isThinking) return
    const userMsg: Message = { role: 'user', content }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setIsThinking(true)
    try {
      const allMsgs = [...messages, userMsg]
      const reply = await chatWithAssistant(allMsgs, medicine ?? null, lang as 'en' | 'ta')
      setMessages(prev => [...prev, { role: 'assistant', content: reply }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, AI is unavailable. Please check your API key.' }])
    } finally {
      setIsThinking(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); sendMessage(input) }

  return (
    <>
      {/* Floating button */}
      <AnimatePresence>
        {!isChatOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setChatOpen(true)}
            className="fixed bottom-24 right-6 z-50 md:bottom-8 w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-indigo-500 flex items-center justify-center shadow-xl shadow-primary/40 hover:shadow-primary/60 transition-shadow"
          >
            <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 2 }}>
              <BrainCircuit className="w-7 h-7 text-white" />
            </motion.div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-24 right-4 md:bottom-8 md:right-8 z-50 w-[calc(100vw-2rem)] max-w-md h-[520px] flex flex-col bg-slate-900 border border-white/15 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-primary/20 to-indigo-500/10 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-indigo-500 flex items-center justify-center">
                  <BrainCircuit className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">{t('ai.title')}</h3>
                  {medicine && <p className="text-[11px] text-slate-400 truncate max-w-[180px]">{medicine.name}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleLang}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-300 border border-white/10"
                >
                  <Globe className="w-3 h-3" />
                  {lang === 'en' ? 'EN' : 'தமிழ்'}
                </button>
                <button onClick={() => setChatOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="px-4 py-2 bg-amber-500/5 border-b border-amber-500/15 flex items-center gap-2">
              <AlertTriangle className="w-3 h-3 text-amber-400 flex-shrink-0" />
              <p className="text-[10px] text-amber-400/80">{t('ai.disclaimer')}</p>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {messages.length === 0 && (
                <div className="text-center py-8">
                  <BrainCircuit className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                  <p className="text-sm text-slate-500 mb-4">{t('ai.subtitle')}</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {suggestedQuestions.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => sendMessage(q)}
                        className="text-xs px-3 py-1.5 rounded-full bg-primary/10 text-primary-300 border border-primary/20 hover:bg-primary/20 transition-colors text-left"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                  <div className={cn(
                    'max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed',
                    msg.role === 'user'
                      ? 'bg-primary text-white rounded-br-sm'
                      : 'bg-slate-800 text-slate-200 rounded-bl-sm border border-white/10'
                  )}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {isThinking && (
                <div className="flex justify-start">
                  <div className="bg-slate-800 border border-white/10 px-4 py-3 rounded-2xl rounded-bl-sm">
                    <div className="flex items-center gap-1">
                      {[0, 0.2, 0.4].map(delay => (
                        <motion.div
                          key={delay}
                          className="w-2 h-2 bg-primary-400 rounded-full"
                          animate={{ y: [0, -4, 0] }}
                          transition={{ repeat: Infinity, duration: 0.6, delay }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSubmit} className="px-4 py-3 border-t border-white/10 flex gap-2">
              <button
                type="button"
                onClick={() => startListening(lang as 'en' | 'ta', (text) => sendMessage(text))}
                className={cn('p-2.5 rounded-xl transition-all', isListening ? 'bg-red-500 text-white' : 'text-slate-400 hover:text-primary-400 hover:bg-primary/10')}
              >
                <Mic className="w-4 h-4" />
              </button>
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder={t('ai.placeholder')}
                disabled={isThinking}
                className="flex-1 bg-slate-800 border border-white/10 text-white placeholder:text-slate-500 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/50 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!input.trim() || isThinking}
                className="p-2.5 rounded-xl bg-primary hover:bg-primary-dark disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <Send className="w-4 h-4 text-white" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
