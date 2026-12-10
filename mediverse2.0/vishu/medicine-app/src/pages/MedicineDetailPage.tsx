import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft, Star, Bookmark, Share2, AlertTriangle, CheckCircle,
  XCircle, Info, Pill, Clock, Thermometer, Package, Building,
  Baby, Car, Heart, Activity, Droplets, ShieldCheck, ExternalLink
} from 'lucide-react'
import { useMedicine } from '../hooks/useMedicines'
import { incrementViewCount } from '../services/medicineService'
import { useLanguage } from '../hooks/useLanguage'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { VoiceReader } from '../components/ai/VoiceReader'
import { AIChatbot } from '../components/ai/AIChatbot'
import { pageVariants } from '../lib/animations'
import { formatPrice, formatDate, getPregnancySafetyInfo, getPrescriptionTypeLabel, getMedicineTypeIcon } from '../lib/utils'

export function MedicineDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { lang, tMed, t } = useLanguage()
  const { data: medicine, isLoading, error } = useMedicine(slug ?? '')
  const [activeTab, setActiveTab] = useState('overview')
  const [bookmarked, setBookmarked] = useState(false)

  useEffect(() => {
    if (medicine?.id) incrementViewCount(medicine.id)
    window.scrollTo(0, 0)
  }, [medicine?.id])

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'uses', label: 'Uses' },
    { id: 'dosage', label: 'Dosage' },
    { id: 'how-it-works', label: 'How It Works' },
    { id: 'side-effects', label: 'Side Effects' },
    { id: 'warnings', label: 'Warnings' },
    { id: 'safety', label: 'Safety' },
    { id: 'storage', label: 'Storage' },
    { id: 'reviews', label: 'Reviews' },
  ]

  const scrollToSection = (id: string) => {
    setActiveTab(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-14 h-14 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Loading medicine info...</p>
        </div>
      </div>
    )
  }

  if (error || !medicine) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <XCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Medicine Not Found</h2>
          <p className="text-slate-400 mb-6">The medicine you're looking for doesn't exist.</p>
          <Button onClick={() => navigate('/search')}>Search Medicines</Button>
        </div>
      </div>
    )
  }

  const prescInfo = getPrescriptionTypeLabel(medicine.prescription_type)
  const pregnancyInfo = getPregnancySafetyInfo(medicine.pregnancy_safety)

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
      {/* Back button */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {/* HERO SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
          {/* Left: Image */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="relative"
          >
            <div
              className="aspect-square max-w-md mx-auto rounded-3xl overflow-hidden flex items-center justify-center"
              style={{ background: `linear-gradient(135deg, ${medicine.category?.color ?? '#0EA5E9'}15, transparent)` }}
            >
              {medicine.image_url ? (
                <img src={medicine.image_url} alt={medicine.name} className="w-full h-full object-contain p-8" />
              ) : (
                <div className="flex flex-col items-center gap-4">
                  <div className="text-8xl">{getMedicineTypeIcon(medicine.medicine_type)}</div>
                  <motion.div
                    animate={{ rotateY: [0, 360] }}
                    transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <Pill className="w-16 h-16 text-primary/30" />
                  </motion.div>
                </div>
              )}
            </div>

            {/* Floating badges */}
            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
              {medicine.is_emergency && <Badge variant="emergency" pulse>EMERGENCY</Badge>}
              {medicine.is_new && <Badge variant="new" pulse>NEW</Badge>}
              {medicine.is_trending && <Badge variant="trending">TRENDING</Badge>}
              {medicine.is_featured && <Badge variant="info">FEATURED</Badge>}
            </div>
          </motion.div>

          {/* Right: Info */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col"
          >
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-display mb-1">
              {tMed(medicine.name, medicine.name_ta)}
            </h1>
            {medicine.name_ta && lang === 'en' && (
              <p className="text-lg text-slate-400 font-tamil mb-3">{medicine.name_ta}</p>
            )}

            {/* Chips */}
            <div className="flex flex-wrap gap-2 mb-4">
              {medicine.generic_name && (
                <span className="px-3 py-1 rounded-full bg-slate-800 border border-white/10 text-sm text-slate-300">
                  Generic: {medicine.generic_name}
                </span>
              )}
              {medicine.brand_name && (
                <span className="px-3 py-1 rounded-full bg-slate-800 border border-white/10 text-sm text-slate-400">
                  Brand: {medicine.brand_name}
                </span>
              )}
            </div>

            {/* Type badges */}
            <div className="flex flex-wrap gap-2 mb-5">
              <span className="px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/20 text-primary-300 text-sm font-medium">
                {getMedicineTypeIcon(medicine.medicine_type)} {medicine.medicine_type}
              </span>
              <span className={`px-3 py-1.5 rounded-xl border text-sm font-bold ${prescInfo.color}`}>
                {prescInfo.label}
              </span>
              {medicine.is_available ? (
                <Badge variant="success">Available</Badge>
              ) : (
                <Badge variant="danger">Unavailable</Badge>
              )}
            </div>

            {/* Rating */}
            <div className="flex items-center gap-3 mb-5">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map(i => (
                  <Star key={i} className={`w-5 h-5 ${i <= Math.round(medicine.rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-700'}`} />
                ))}
              </div>
              <span className="text-xl font-bold text-white">{medicine.rating.toFixed(1)}</span>
              <span className="text-sm text-slate-500">({medicine.view_count.toLocaleString()} views)</span>
            </div>

            {/* Price box */}
            {medicine.price_inr && (
              <div className="p-4 bg-slate-900/60 border border-white/10 rounded-2xl mb-5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-3xl font-extrabold text-primary-300">{formatPrice(medicine.price_inr)}</span>
                    {medicine.pack_size && <p className="text-xs text-slate-500 mt-0.5">per {medicine.pack_size}</p>}
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Category</p>
                    <p className="text-sm font-semibold text-white">{medicine.category?.name}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-3 mb-6">
              <Button
                variant={bookmarked ? 'primary' : 'ghost'}
                onClick={() => setBookmarked(!bookmarked)}
                size="md"
              >
                <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
                {bookmarked ? 'Bookmarked' : 'Bookmark'}
              </Button>
              <VoiceReader medicine={medicine} />
              <Button
                variant="ghost"
                size="md"
                onClick={() => navigator.share?.({ title: medicine.name, url: window.location.href })}
              >
                <Share2 className="w-4 h-4" />
                Share
              </Button>
            </div>

            {/* Quick info pills */}
            <div className="grid grid-cols-2 gap-3">
              {medicine.before_after_food && (
                <div className="flex items-center gap-2 p-2.5 bg-slate-800/50 rounded-xl border border-white/5">
                  <Clock className="w-4 h-4 text-primary-400 flex-shrink-0" />
                  <span className="text-xs text-slate-300">{medicine.before_after_food}</span>
                </div>
              )}
              {medicine.storage_temp && (
                <div className="flex items-center gap-2 p-2.5 bg-slate-800/50 rounded-xl border border-white/5">
                  <Thermometer className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  <span className="text-xs text-slate-300">{medicine.storage_temp}</span>
                </div>
              )}
              {medicine.expiry_months && (
                <div className="flex items-center gap-2 p-2.5 bg-slate-800/50 rounded-xl border border-white/5">
                  <Package className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span className="text-xs text-slate-300">{medicine.expiry_months} months expiry</span>
                </div>
              )}
              {medicine.manufacturer && (
                <div className="flex items-center gap-2 p-2.5 bg-slate-800/50 rounded-xl border border-white/5">
                  <Building className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <span className="text-xs text-slate-300 truncate">{medicine.manufacturer.name}</span>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* STICKY TABS */}
        <div className="sticky top-16 z-20 bg-slate-950/90 backdrop-blur-xl border-b border-white/10 -mx-4 px-4 mb-10">
          <div className="overflow-x-auto scrollbar-hide">
            <div className="flex gap-1 py-3 w-max">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => scrollToSection(tab.id)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    activeTab === tab.id
                      ? 'bg-primary/20 text-primary-300 border border-primary/30'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-12">
          {/* OVERVIEW */}
          <section id="overview">
            <h2 className="text-xl font-bold text-white font-display mb-4">📋 {t('medicine.overview')}</h2>
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6">
              <p className="text-slate-300 leading-relaxed mb-6">
                {tMed(medicine.description, medicine.description_ta)}
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { label: 'Type', value: medicine.medicine_type },
                  { label: 'Category', value: medicine.category?.name ?? 'N/A' },
                  { label: 'Pack Size', value: medicine.pack_size ?? 'N/A' },
                  { label: 'Price', value: formatPrice(medicine.price_inr) },
                  { label: 'Last Updated', value: formatDate(medicine.updated_at) },
                  { label: 'Min Age', value: medicine.min_age_years === 0 ? 'All ages' : `${medicine.min_age_years}+ years` },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-slate-800/50 rounded-xl p-3">
                    <p className="text-xs text-slate-500 mb-1">{label}</p>
                    <p className="text-sm font-semibold text-white">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* USES */}
          <section id="uses">
            <h2 className="text-xl font-bold text-white font-display mb-4">✅ {t('medicine.uses')}</h2>
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6">
              {medicine.why_prescribed && (
                <p className="text-slate-300 leading-relaxed mb-6">
                  {tMed(medicine.why_prescribed, medicine.why_prescribed_ta)}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                {(lang === 'ta' ? medicine.uses_ta : medicine.uses)?.map((use, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    viewport={{ once: true }}
                    className="flex items-center gap-3 p-3 bg-emerald-500/5 border border-emerald-500/15 rounded-xl"
                  >
                    <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span className="text-sm text-slate-300">{use}</span>
                  </motion.div>
                ))}
              </div>
              {medicine.symptoms_treated && medicine.symptoms_treated.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Symptoms Treated</p>
                  <div className="flex flex-wrap gap-2">
                    {medicine.symptoms_treated.map((s, i) => (
                      <span key={i} className="px-3 py-1.5 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-300 text-xs font-medium">{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* DOSAGE */}
          <section id="dosage">
            <h2 className="text-xl font-bold text-white font-display mb-4">💊 {t('medicine.dosage')}</h2>
            <div className="space-y-4">
              <div className="bg-slate-900/60 border border-white/10 rounded-2xl overflow-hidden">
                <div className="grid grid-cols-3 bg-slate-800/50">
                  {['Patient', 'Dose', 'Frequency'].map(h => (
                    <div key={h} className="px-4 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-white/10">{h}</div>
                  ))}
                </div>
                {[
                  { patient: '👤 Adult', dose: medicine.dosage_adult, freq: medicine.dosage_frequency },
                  { patient: '👶 Child', dose: medicine.dosage_child, freq: medicine.dosage_frequency },
                  { patient: '👴 Elderly', dose: medicine.dosage_elderly, freq: medicine.dosage_frequency },
                ].filter(r => r.dose).map((row, i) => (
                  <div key={i} className="grid grid-cols-3 border-b border-white/5 last:border-0">
                    <div className="px-4 py-4 text-sm font-semibold text-white">{row.patient}</div>
                    <div className="px-4 py-4 text-sm text-slate-300">{row.dose ?? 'N/A'}</div>
                    <div className="px-4 py-4 text-sm text-slate-400">{row.freq ?? 'N/A'}</div>
                  </div>
                ))}
              </div>

              {medicine.before_after_food && (
                <div className="p-4 bg-sky-500/5 border border-sky-500/20 rounded-2xl flex items-start gap-3">
                  <Clock className="w-5 h-5 text-sky-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-sky-300 mb-0.5">Food Timing</p>
                    <p className="text-sm text-slate-400">{medicine.before_after_food}</p>
                  </div>
                </div>
              )}

              {medicine.missed_dose_instructions && (
                <details className="bg-amber-500/5 border border-amber-500/20 rounded-2xl">
                  <summary className="px-5 py-4 cursor-pointer text-sm font-semibold text-amber-300 flex items-center gap-2">
                    <Info className="w-4 h-4" />
                    Missed Dose Instructions
                  </summary>
                  <div className="px-5 pb-4">
                    <p className="text-sm text-slate-400">{medicine.missed_dose_instructions}</p>
                  </div>
                </details>
              )}

              {medicine.overdose_warning && (
                <div className="p-5 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5 animate-pulse" />
                  <div>
                    <p className="text-sm font-bold text-red-300 mb-1">🚨 Overdose Warning</p>
                    <p className="text-sm text-slate-400">{medicine.overdose_warning}</p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* HOW IT WORKS */}
          <section id="how-it-works">
            <h2 className="text-xl font-bold text-white font-display mb-4">🧬 {t('medicine.how_it_works')}</h2>
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6">
              <p className="text-slate-300 leading-relaxed">
                {tMed(medicine.how_it_works, medicine.how_it_works_ta)}
              </p>
            </div>
          </section>

          {/* SIDE EFFECTS */}
          <section id="side-effects">
            <h2 className="text-xl font-bold text-white font-display mb-4">⚠️ {t('medicine.side_effects')}</h2>
            <div className="space-y-4">
              {/* Common */}
              {medicine.side_effects && medicine.side_effects.length > 0 && (
                <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-5">
                  <p className="text-sm font-bold text-emerald-400 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-400 rounded-full" />
                    {t('side_effects.common')}
                  </p>
                  <p className="text-xs text-slate-500 mb-3">{t('side_effects.common_desc')}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(lang === 'ta' ? medicine.side_effects_ta : medicine.side_effects)?.map((se, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm text-slate-300">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-500/60 flex-shrink-0" />
                        {se}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Serious */}
              {medicine.serious_side_effects && medicine.serious_side_effects.length > 0 && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-5">
                  <p className="text-sm font-bold text-red-400 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 bg-red-400 rounded-full animate-pulse" />
                    {t('side_effects.serious')}
                  </p>
                  <p className="text-xs text-slate-500 mb-3">{t('side_effects.serious_desc')}</p>
                  <div className="space-y-2">
                    {medicine.serious_side_effects.map((se, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm text-red-300">
                        <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                        {se}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* WARNINGS */}
          <section id="warnings">
            <h2 className="text-xl font-bold text-white font-display mb-4">🛡️ {t('medicine.warnings')}</h2>
            <div className="space-y-4">
              {medicine.warnings && medicine.warnings.length > 0 && (
                <div className="space-y-2">
                  {medicine.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 bg-amber-500/5 border border-amber-500/15 rounded-xl">
                      <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-slate-300">{w}</span>
                    </div>
                  ))}
                </div>
              )}
              {medicine.contraindications && medicine.contraindications.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-red-400 mb-2">❌ Contraindications</p>
                  <div className="space-y-2">
                    {medicine.contraindications.map((c, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 bg-red-500/5 border border-red-500/15 rounded-xl">
                        <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-slate-300">{c}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {medicine.drug_interactions && medicine.drug_interactions.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-slate-300 mb-2">💊 Drug Interactions</p>
                  <div className="flex flex-wrap gap-2">
                    {medicine.drug_interactions.map((d, i) => (
                      <span key={i} className="px-3 py-1.5 rounded-full bg-slate-800 border border-white/10 text-xs text-slate-400 hover:border-primary/30 hover:text-primary-300 transition-colors cursor-pointer">
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* SAFETY */}
          <section id="safety">
            <h2 className="text-xl font-bold text-white font-display mb-4">🔒 {t('medicine.safety')}</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { icon: '🤰', label: t('safety.pregnancy'), value: pregnancyInfo.label, color: pregnancyInfo.color },
                { icon: '🤱', label: t('safety.breastfeeding'), value: medicine.breastfeeding_safe === true ? t('safety.safe') : medicine.breastfeeding_safe === false ? t('safety.avoid') : t('safety.consult_doctor'), color: medicine.breastfeeding_safe ? 'text-emerald-400' : 'text-amber-400' },
                { icon: '👶', label: t('safety.children'), value: medicine.child_safe ? t('safety.safe') : t('safety.avoid'), color: medicine.child_safe ? 'text-emerald-400' : 'text-red-400' },
                { icon: '🚗', label: t('safety.driving'), value: medicine.driving_safe ? t('safety.safe') : t('safety.avoid'), color: medicine.driving_safe ? 'text-emerald-400' : 'text-red-400' },
                { icon: '📅', label: 'Min Age', value: medicine.min_age_years === 0 ? 'All ages' : `${medicine.min_age_years}+ years`, color: 'text-slate-300' },
                { icon: '⏳', label: 'Expiry', value: medicine.expiry_months ? `${medicine.expiry_months} months` : 'Check package', color: 'text-slate-300' },
              ].map(({ icon, label, value, color }) => (
                <div key={label} className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 text-center">
                  <div className="text-3xl mb-2">{icon}</div>
                  <p className="text-xs text-slate-500 mb-1">{label}</p>
                  <p className={`text-sm font-bold ${color}`}>{value}</p>
                </div>
              ))}
            </div>
          </section>

          {/* STORAGE */}
          <section id="storage">
            <h2 className="text-xl font-bold text-white font-display mb-4">📦 Storage</h2>
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6">
              {medicine.storage_instructions && (
                <p className="text-slate-300 mb-4">{medicine.storage_instructions}</p>
              )}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {medicine.storage_temp && (
                  <div className="flex items-center gap-3 p-3 bg-blue-500/5 border border-blue-500/15 rounded-xl">
                    <Thermometer className="w-5 h-5 text-blue-400" />
                    <div>
                      <p className="text-xs text-slate-500">Temperature</p>
                      <p className="text-sm font-semibold text-white">{medicine.storage_temp}</p>
                    </div>
                  </div>
                )}
                {medicine.expiry_months && (
                  <div className="flex items-center gap-3 p-3 bg-amber-500/5 border border-amber-500/15 rounded-xl">
                    <Package className="w-5 h-5 text-amber-400" />
                    <div>
                      <p className="text-xs text-slate-500">Shelf Life</p>
                      <p className="text-sm font-semibold text-white">{medicine.expiry_months} months</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* REVIEWS placeholder */}
          <section id="reviews">
            <h2 className="text-xl font-bold text-white font-display mb-4">⭐ {t('medicine.reviews')}</h2>
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-8 text-center">
              <div className="text-5xl mb-3">{medicine.rating.toFixed(1)}</div>
              <div className="flex items-center justify-center gap-1 mb-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <Star key={i} className={`w-6 h-6 ${i <= Math.round(medicine.rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-700'}`} />
                ))}
              </div>
              <p className="text-slate-400 text-sm mb-4">Based on user ratings</p>
              <Button variant="ghost" onClick={() => {}}>
                {t('medicine.write_review')}
              </Button>
            </div>
          </section>
        </div>
      </div>

      {/* AI Chatbot with medicine context */}
      <AIChatbot medicine={medicine} />
    </motion.div>
  )
}
