import { useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Heart, Eye, Star, AlertTriangle, Pill } from 'lucide-react'
import type { Medicine } from '../../types/medicine'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { cn, formatPrice, getMedicineTypeIcon, getPrescriptionTypeLabel, isUpdatedRecently } from '../../lib/utils'
import { cardVariants } from '../../lib/animations'
import { useLanguage } from '../../hooks/useLanguage'

interface MedicineCardProps {
  medicine: Medicine
  onBookmark?: (id: string, bookmarked: boolean) => void
  isBookmarked?: boolean
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} className={cn('w-3 h-3', i <= Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-600')} />
      ))}
      <span className="text-xs text-slate-400 ml-1">{rating.toFixed(1)}</span>
    </div>
  )
}

export function MedicineCard({ medicine, onBookmark, isBookmarked: initBookmarked = false }: MedicineCardProps) {
  const navigate = useNavigate()
  const { tMed } = useLanguage()
  const [bookmarked, setBookmarked] = useState(initBookmarked)
  const [tilt, setTilt] = useState({ x: 0, y: 0 })

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientY - rect.top) / rect.height - 0.5) * 10
    const y = -((e.clientX - rect.left) / rect.width - 0.5) * 10
    setTilt({ x, y })
  }, [])

  const handleMouseLeave = useCallback(() => setTilt({ x: 0, y: 0 }), [])

  const handleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation()
    const next = !bookmarked
    setBookmarked(next)
    onBookmark?.(medicine.id, next)
  }

  const handleNavigate = () => navigate(`/medicine/${medicine.slug}`)
  const prescInfo = getPrescriptionTypeLabel(medicine.prescription_type)
  const isUpdated = isUpdatedRecently(medicine.updated_at)

  return (
    <motion.div
      variants={cardVariants}
      initial="initial"
      animate="animate"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        transition: 'transform 0.15s ease-out',
      }}
      className="group relative bg-slate-900/70 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden cursor-pointer hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10 transition-all duration-300"
      onClick={handleNavigate}
    >
      {/* Badge row */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-1">
        {medicine.is_emergency && <Badge variant="emergency" pulse>EMERGENCY</Badge>}
        {medicine.is_new && !medicine.is_emergency && <Badge variant="new" pulse>NEW</Badge>}
        {isUpdated && !medicine.is_new && !medicine.is_emergency && <Badge variant="updated">UPDATED</Badge>}
        {medicine.is_trending && !medicine.is_new && !medicine.is_emergency && <Badge variant="trending">TRENDING</Badge>}
      </div>

      {/* Bookmark */}
      <button
        onClick={handleBookmark}
        className="absolute top-3 right-3 z-10 p-2 rounded-xl bg-black/40 backdrop-blur-sm hover:bg-black/60 transition-all"
      >
        <Heart className={cn('w-4 h-4 transition-all', bookmarked ? 'text-red-400 fill-red-400 scale-110' : 'text-slate-300')} />
      </button>

      {/* Image / Placeholder */}
      <div className="relative h-44 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center overflow-hidden">
        {medicine.image_url ? (
          <img
            src={medicine.image_url}
            alt={medicine.name}
            className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="text-5xl">{getMedicineTypeIcon(medicine.medicine_type)}</div>
            <motion.div
              animate={{ rotateY: [0, 360] }}
              transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
              style={{ transformStyle: 'preserve-3d' }}
            >
              <Pill className="w-8 h-8 text-primary/30" />
            </motion.div>
          </div>
        )}
        {/* Rating overlay */}
        <div className="absolute bottom-3 left-3">
          <div className="flex items-center gap-1 bg-black/50 backdrop-blur-sm rounded-lg px-2 py-1">
            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
            <span className="text-xs text-white font-semibold">{medicine.rating.toFixed(1)}</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        <h3 className="font-bold text-base text-white mb-0.5 group-hover:text-primary-300 transition-colors font-display line-clamp-1">
          {tMed(medicine.name, medicine.name_ta)}
        </h3>
        <p className="text-xs text-slate-500 italic mb-3 truncate">{medicine.generic_name}</p>

        {/* Type badges */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary-300 border border-primary/20 font-medium">
            {getMedicineTypeIcon(medicine.medicine_type)} {medicine.medicine_type}
          </span>
          <span className={cn('text-[11px] px-2 py-0.5 rounded-full border font-bold', prescInfo.color)}>
            {prescInfo.label}
          </span>
        </div>

        {/* Description */}
        {medicine.short_description && (
          <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 mb-4">
            {medicine.short_description}
          </p>
        )}

        {/* Star rating */}
        <StarRating rating={medicine.rating} />

        {/* Price + CTA */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/10">
          <div>
            {medicine.price_inr ? (
              <span className="text-lg font-extrabold text-primary-300">{formatPrice(medicine.price_inr)}</span>
            ) : (
              <span className="text-sm text-slate-500 italic">Price N/A</span>
            )}
            {medicine.pack_size && (
              <p className="text-[10px] text-slate-500">{medicine.pack_size}</p>
            )}
          </div>
          <Button size="sm" variant="primary" onClick={(e) => { e.stopPropagation(); handleNavigate() }}>
            <Eye className="w-3.5 h-3.5" />
            Details
          </Button>
        </div>
      </div>

      {/* Prescription warning */}
      {medicine.prescription_type !== 'otc' && (
        <div className="px-5 pb-4">
          <div className="flex items-center gap-1.5 text-[11px] text-amber-400/80">
            <AlertTriangle className="w-3 h-3" />
            Requires prescription
          </div>
        </div>
      )}
    </motion.div>
  )
}
