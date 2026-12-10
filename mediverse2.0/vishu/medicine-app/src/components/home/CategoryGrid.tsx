import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Activity, AlertTriangle, Baby, Brain, Building, Circle, Droplet, Eye, Heart, Moon, Shield, Star, Thermometer, Wind, Zap } from 'lucide-react'
import type { Category } from '../../types/medicine'
import { useLanguage } from '../../hooks/useLanguage'
import { CategoryCardSkeleton } from '../ui/Skeleton'
import { staggerContainer, cardVariants } from '../../lib/animations'

const ICON_MAP: Record<string, React.ElementType> = {
  Zap, Thermometer, Wind, Shield, Star, Activity, Heart, Circle, Eye, Baby, AlertTriangle, Droplet, Moon, Building, Brain
}

interface CategoryGridProps {
  categories: Category[]
  isLoading?: boolean
}

export function CategoryGrid({ categories, isLoading = false }: CategoryGridProps) {
  const navigate = useNavigate()
  const { tMed } = useLanguage()

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => <CategoryCardSkeleton key={i} />)}
      </div>
    )
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4"
    >
      {categories.map((cat) => {
        const Icon = ICON_MAP[cat.icon ?? 'Circle'] ?? Circle
        return (
          <motion.button
            key={cat.id}
            variants={cardVariants}
            onClick={() => navigate(`/category/${cat.slug}`)}
            className="group relative bg-slate-900/60 backdrop-blur-sm border border-white/10 rounded-2xl p-5 text-left hover:border-white/25 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl overflow-hidden"
            style={{ '--cat-color': cat.color ?? '#0EA5E9' } as React.CSSProperties}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
          >
            {/* Background gradient */}
            <div
              className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-300 rounded-2xl"
              style={{ background: `radial-gradient(circle at 30% 30%, ${cat.color ?? '#0EA5E9'}, transparent 70%)` }}
            />

            {/* Icon */}
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110"
              style={{ backgroundColor: `${cat.color ?? '#0EA5E9'}20`, border: `1px solid ${cat.color ?? '#0EA5E9'}30` }}
            >
              <Icon className="w-6 h-6" style={{ color: cat.color ?? '#0EA5E9' }} />
            </div>

            <h3 className="font-bold text-sm text-white mb-0.5 font-display">{cat.name}</h3>
            {cat.name_ta && (
              <p className="text-xs text-slate-500 font-tamil mb-2">{cat.name_ta}</p>
            )}
            <p className="text-[11px] text-slate-500">{cat.medicine_count} medicines</p>
          </motion.button>
        )
      })}
    </motion.div>
  )
}
