import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Pause, Square, Volume2 } from 'lucide-react'
import { useVoice } from '../../hooks/useVoice'
import { useLanguage } from '../../hooks/useLanguage'
import type { Medicine } from '../../types/medicine'

interface VoiceReaderProps {
  medicine: Medicine
}

export function VoiceReader({ medicine }: VoiceReaderProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [speed, setSpeed] = useState(1)
  const { isSpeaking, speak, pauseSpeaking, resumeSpeaking, stopSpeaking } = useVoice()
  const { lang, tMed } = useLanguage()

  const buildScript = (): string => {
    const name = tMed(medicine.name, medicine.name_ta) ?? medicine.name
    const uses = tMed(medicine.uses?.join(', '), medicine.uses_ta?.join(', ')) ?? ''
    const dosage = lang === 'ta'
      ? `பெரியவர்களுக்கு: ${medicine.dosage_adult ?? 'கிடைக்கவில்லை'}`
      : `Adult dosage: ${medicine.dosage_adult ?? 'Not available'}`
    const warning = lang === 'ta' ? medicine.warnings?.join('. ') ?? '' : medicine.warnings?.join('. ') ?? ''
    const storage = medicine.storage_instructions ?? ''

    return lang === 'ta'
      ? `${name}. இந்த மருந்து பயன்படுகிறது: ${uses}. அளவு: ${dosage}. எச்சரிக்கைகள்: ${warning}. சேமிப்பு: ${storage}.`
      : `${name}. This medicine is used for: ${uses}. ${dosage}. Warnings: ${warning}. Storage: ${storage}.`
  }

  const handlePlay = () => {
    const script = buildScript()
    speak(script, lang as 'en' | 'ta', speed)
    setIsVisible(true)
    setIsPaused(false)
  }

  const handlePause = () => {
    pauseSpeaking()
    setIsPaused(true)
  }

  const handleResume = () => {
    resumeSpeaking()
    setIsPaused(false)
  }

  const handleStop = () => {
    stopSpeaking()
    setIsPaused(false)
  }

  return (
    <div>
      <button
        onClick={isSpeaking ? handleStop : handlePlay}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary/10 border border-secondary/20 text-secondary-500 hover:bg-secondary/20 transition-all text-sm font-medium"
      >
        <Volume2 className="w-4 h-4" />
        {isSpeaking ? 'Stop' : 'Read Aloud'}
      </button>

      <AnimatePresence>
        {(isSpeaking || (isVisible && !isSpeaking)) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 md:bottom-8 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:w-auto md:min-w-[360px] z-40 bg-slate-900 border border-white/15 rounded-2xl shadow-2xl shadow-black/50 p-4"
          >
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {!isSpeaking || isPaused ? (
                  <button
                    onClick={isPaused ? handleResume : handlePlay}
                    className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-white hover:bg-secondary-600 transition-colors"
                  >
                    <Play className="w-5 h-5" />
                  </button>
                ) : (
                  <button
                    onClick={handlePause}
                    className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-white hover:bg-amber-600 transition-colors"
                  >
                    <Pause className="w-5 h-5" />
                  </button>
                )}
                <button
                  onClick={handleStop}
                  className="w-10 h-10 rounded-xl bg-slate-700 flex items-center justify-center text-slate-300 hover:bg-slate-600 transition-colors"
                >
                  <Square className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1">
                <div className="text-xs text-slate-400 mb-1">
                  {isSpeaking ? (isPaused ? 'Paused' : 'Reading aloud...') : 'Finished'}
                </div>
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  {isSpeaking && !isPaused && (
                    <motion.div
                      className="h-full bg-secondary rounded-full"
                      animate={{ width: ['0%', '100%'] }}
                      transition={{ duration: 30, ease: 'linear', repeat: Infinity }}
                    />
                  )}
                </div>
              </div>

              <select
                value={speed}
                onChange={e => setSpeed(Number(e.target.value))}
                className="bg-slate-800 border border-white/10 text-slate-300 rounded-lg px-2 py-1 text-xs"
              >
                {[0.75, 1, 1.25, 1.5, 2].map(s => (
                  <option key={s} value={s}>{s}x</option>
                ))}
              </select>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
