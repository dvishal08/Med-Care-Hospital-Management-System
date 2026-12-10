import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useCategoryMedicines, useCategories } from '../hooks/useMedicines'
import { MedicineGrid } from '../components/medicine/MedicineGrid'
import { pageVariants } from '../lib/animations'
import { useLanguage } from '../hooks/useLanguage'

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>()
  const { tMed } = useLanguage()
  const { data: categories = [] } = useCategories()
  const { data: medicines = [], isLoading } = useCategoryMedicines(slug ?? '')
  const category = categories.find(c => c.slug === slug)

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" className="min-h-screen pt-20 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-10">
          {category && (
            <div className="flex items-center gap-4 mb-4">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
                style={{ backgroundColor: `${category.color ?? '#0EA5E9'}20`, border: `1px solid ${category.color ?? '#0EA5E9'}30` }}
              >
                💊
              </div>
              <div>
                <h1 className="text-3xl font-extrabold text-white font-display">{category.name}</h1>
                {category.name_ta && (
                  <p className="text-slate-400 font-tamil">{category.name_ta}</p>
                )}
              </div>
            </div>
          )}
          <p className="text-slate-400 text-sm">{medicines.length} medicines in this category</p>
        </div>
        <MedicineGrid medicines={medicines} isLoading={isLoading} />
      </div>
    </motion.div>
  )
}
