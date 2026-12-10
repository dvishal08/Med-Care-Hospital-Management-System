import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import type { Medicine } from '../../types/medicine'
import { MedicineCard } from '../medicine/MedicineCard'
import { MedicineCardSkeleton } from '../ui/Skeleton'
import { staggerContainer } from '../../lib/animations'

interface MedicineSectionProps {
  title: string
  titleTa?: string
  medicines: Medicine[]
  isLoading?: boolean
  viewAllLink?: string
  horizontal?: boolean
}

export function MedicineSection({ title, medicines, isLoading = false, viewAllLink, horizontal = false }: MedicineSectionProps) {
  const navigate = useNavigate()

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-white font-display">{title}</h2>
        {viewAllLink && (
          <button
            onClick={() => navigate(viewAllLink)}
            className="flex items-center gap-1 text-sm font-semibold text-primary-400 hover:text-primary-300 transition-colors"
          >
            See All <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {horizontal ? (
        <div className="overflow-x-auto -mx-4 px-4 pb-4">
          <motion.div
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="flex gap-4"
            style={{ width: 'max-content' }}
          >
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="w-72 flex-shrink-0"><MedicineCardSkeleton /></div>
              ))
              : medicines.map(medicine => (
                <div key={medicine.id} className="w-72 flex-shrink-0">
                  <MedicineCard medicine={medicine} />
                </div>
              ))
            }
          </motion.div>
        </div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        >
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <MedicineCardSkeleton key={i} />)
            : medicines.map(medicine => <MedicineCard key={medicine.id} medicine={medicine} />)
          }
        </motion.div>
      )}
    </section>
  )
}
