import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Camera, Search, BrainCircuit, ChevronDown, Pill } from 'lucide-react'
import { Button } from '../ui/Button'
import { SearchBar } from './SearchBar'
import { useLanguage } from '../../hooks/useLanguage'
import { heroFloat } from '../../lib/animations'

const FloatingPill = ({ style, color }: { style: React.CSSProperties; color: string }) => (
  <motion.div
    variants={heroFloat}
    animate="animate"
    className="absolute hidden md:flex items-center justify-center rounded-2xl opacity-20"
    style={{ ...style, backgroundColor: color, width: 56, height: 56 }}
  >
    <Pill className="w-7 h-7 text-white" />
  </motion.div>
)

export function HeroSection() {
  const navigate = useNavigate()
  const { t, lang } = useLanguage()

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden px-4">
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-sky-950/50 to-slate-950" />
      <div className="absolute inset-0">
        <div className="absolute top-20 left-10 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-3xl" />
      </div>

      {/* Floating pills */}
      <FloatingPill style={{ top: '15%', left: '8%', animationDelay: '0s' }} color="#0EA5E9" />
      <FloatingPill style={{ top: '25%', right: '10%', animationDelay: '1s' }} color="#10B981" />
      <FloatingPill style={{ bottom: '30%', left: '5%', animationDelay: '2s' }} color="#6366F1" />
      <FloatingPill style={{ bottom: '20%', right: '8%', animationDelay: '0.5s' }} color="#F59E0B" />
      <FloatingPill style={{ top: '60%', left: '15%', animationDelay: '1.5s' }} color="#EC4899" />
      <FloatingPill style={{ top: '40%', right: '5%', animationDelay: '2.5s' }} color="#8B5CF6" />

      {/* Content */}
      <div className="relative z-10 text-center max-w-4xl mx-auto">
        {/* Eyebrow */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center justify-center gap-2 mb-6"
        >
          <div className="flex items-center gap-2 bg-primary/15 border border-primary/25 text-primary-300 rounded-full px-4 py-1.5 text-sm font-medium">
            <BrainCircuit className="w-4 h-4" />
            AI-Powered Medicine Intelligence
          </div>
        </motion.div>

        {/* Main headline */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white leading-tight font-display mb-4"
        >
          {lang === 'ta' ? 'உங்கள் மருந்தை' : 'Know Your'}
          <span className="block text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
            {lang === 'ta' ? 'அறிந்து கொள்ளுங்கள்.' : 'Medicine.'}
          </span>
        </motion.h1>

        {/* Bilingual subtitle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-4"
        >
          <p className="text-xl text-slate-400 mb-1">{t('hero.description')}</p>
          <p className="text-lg text-primary-400/70 font-tamil">
            {lang === 'en' ? 'உங்கள் மருந்தை அறிந்து கொள்ளுங்கள்' : 'Know Your Medicine'}
          </p>
        </motion.div>

        {/* Search bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-10 mb-8"
        >
          <SearchBar />
        </motion.div>

        {/* CTA buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex flex-wrap items-center justify-center gap-3"
        >
          <Button size="lg" variant="primary" onClick={() => navigate('/search')}>
            <Search className="w-5 h-5" />
            {t('hero.cta_search')}
          </Button>
          <Button size="lg" variant="glass" onClick={() => navigate('/scanner')}>
            <Camera className="w-5 h-5" />
            {t('hero.cta_scan')}
          </Button>
          <Button size="lg" variant="ghost" onClick={() => navigate('/search')}>
            <BrainCircuit className="w-5 h-5" />
            {t('hero.cta_ai')}
          </Button>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="flex flex-wrap items-center justify-center gap-8 mt-14 text-slate-400"
        >
          {[
            { num: '200+', label: 'Medicines' },
            { num: '16', label: 'Categories' },
            { num: 'Tamil', label: 'Supported' },
            { num: 'AI', label: 'Powered' },
          ].map(({ num, label }) => (
            <div key={label} className="text-center">
              <div className="text-2xl font-extrabold text-white">{num}</div>
              <div className="text-xs text-slate-500 mt-0.5">{label}</div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="flex flex-col items-center gap-1 text-slate-500"
        >
          <span className="text-xs">Scroll to explore</span>
          <ChevronDown className="w-4 h-4" />
        </motion.div>
      </motion.div>
    </section>
  )
}
