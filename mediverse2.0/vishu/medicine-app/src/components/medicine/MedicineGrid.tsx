import { motion } from 'framer-motion'
import { SearchX } from 'lucide-react'
import type { Medicine } from '../../types/medicine'
import { MedicineCard } from './MedicineCard'
import { MedicineCardSkeleton } from '../ui/Skeleton'
import { staggerContainer } from '../../lib/animations'
import { useLanguage } from '../../hooks/useLanguage'

interface MedicineGridProps {
  medicines: Medicine[]
  isLoading?: boolean
  skeletonCount?: number
  emptyMessage?: string
}

export function MedicineGrid({ medicines, isLoading = false, skeletonCount = 8, emptyMessage }: MedicineGridProps) {
  const { t } = useLanguage()

  if (isLoading) {
    return (
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
      >
        {Array.from({ length: skeletonCount }).map((_, i) => <MedicineCardSkeleton key={i} />)}
      </motion.div>
    )
  }

  if (medicines.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-24 text-center"
      >
        <div className="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center mb-4">
          <SearchX className="w-10 h-10 text-slate-600" />
        </div>
        <h3 className="text-xl font-bold text-slate-400 mb-2">{t('medicine.no_medicines')}</h3>
        <p className="text-sm text-slate-600 max-w-sm">{emptyMessage ?? t('medicine.no_medicines_desc')}</p>
      </motion.div>
    )
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
    >
      {medicines.map(medicine => (
        <MedicineCard key={medicine.id} medicine={medicine} />
      ))}
    </motion.div>
  )
}
