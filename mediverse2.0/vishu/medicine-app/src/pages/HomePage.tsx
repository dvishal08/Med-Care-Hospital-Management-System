import { motion } from 'framer-motion'
import { HeroSection } from '../components/home/HeroSection'
import { CategoryGrid } from '../components/home/CategoryGrid'
import { MedicineSection } from '../components/home/MedicineSection'
import { AIAssistantBanner } from '../components/home/AIAssistantBanner'
import { pageVariants } from '../lib/animations'
import {
  useCategories,
  usePopularMedicines,
  useTrendingMedicines,
  useFeaturedMedicines,
  useEmergencyMedicines,
  useNewlyAdded,
  useRecentlyUpdated,
  useCategoryMedicines,
} from '../hooks/useMedicines'

export function HomePage() {
  const { data: categories = [], isLoading: catLoading } = useCategories()
  const { data: popular = [], isLoading: popLoading } = usePopularMedicines(8)
  const { data: trending = [], isLoading: trendLoading } = useTrendingMedicines(8)
  const { data: featured = [], isLoading: featLoading } = useFeaturedMedicines(6)
  const { data: emergency = [], isLoading: emerLoading } = useEmergencyMedicines(6)
  const { data: newlyAdded = [], isLoading: newLoading } = useNewlyAdded(8)
  const { data: recentlyUpdated = [], isLoading: recentLoading } = useRecentlyUpdated(8)
  const { data: feverMeds = [], isLoading: feverLoading } = useCategoryMedicines('fever', 8)
  const { data: coldMeds = [] } = useCategoryMedicines('cold-cough', 8)
  const { data: headacheMeds = [] } = useCategoryMedicines('headache', 8)

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
      {/* Hero */}
      <HeroSection />

      {/* Main content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24">
        {/* Categories */}
        <section className="mb-16">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-display">Browse by Category</h2>
              <p className="text-slate-400 text-sm mt-1 font-tamil">வகை மூலம் தேடுங்கள்</p>
            </div>
          </div>
          <CategoryGrid categories={categories} isLoading={catLoading} />
        </section>

        {/* AI Banner */}
        <AIAssistantBanner />

        {/* Popular */}
        <MedicineSection
          title="Popular Medicines"
          medicines={popular}
          isLoading={popLoading}
          viewAllLink="/search?sort=popular"
          horizontal
        />

        {/* Featured */}
        {featured.length > 0 && (
          <MedicineSection
            title="⭐ Featured Medicines"
            medicines={featured}
            isLoading={featLoading}
            horizontal
          />
        )}

        {/* Trending */}
        <MedicineSection
          title="🔥 Trending Now"
          medicines={trending}
          isLoading={trendLoading}
          horizontal
        />

        {/* Emergency */}
        <div className="mb-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
              <h2 className="text-2xl font-extrabold text-white font-display">🚨 Emergency Medicines</h2>
            </div>
          </div>
          <div className="p-4 mb-4 bg-red-500/10 border border-red-500/20 rounded-xl">
            <p className="text-sm text-red-400">These medicines require immediate medical supervision. Always consult emergency services for critical situations.</p>
          </div>
          <MedicineSection title="" medicines={emergency} isLoading={emerLoading} horizontal />
        </div>

        {/* Fever */}
        <MedicineSection
          title="🌡️ Fever Medicines"
          medicines={feverMeds}
          isLoading={feverLoading}
          viewAllLink="/category/fever"
          horizontal
        />

        {/* Cold & Cough */}
        {coldMeds.length > 0 && (
          <MedicineSection
            title="🤧 Cold & Cough"
            medicines={coldMeds}
            viewAllLink="/category/cold-cough"
            horizontal
          />
        )}

        {/* Headache */}
        {headacheMeds.length > 0 && (
          <MedicineSection
            title="🧠 Headache Medicines"
            medicines={headacheMeds}
            viewAllLink="/category/headache"
            horizontal
          />
        )}

        {/* Newly Added */}
        <MedicineSection
          title="✨ Newly Added"
          medicines={newlyAdded}
          isLoading={newLoading}
          viewAllLink="/search?sort=new"
          horizontal
        />

        {/* Recently Updated */}
        <MedicineSection
          title="🔄 Recently Updated"
          medicines={recentlyUpdated}
          isLoading={recentLoading}
          horizontal
        />
      </div>
    </motion.div>
  )
}
