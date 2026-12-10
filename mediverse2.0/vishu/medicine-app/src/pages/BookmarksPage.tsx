import { motion } from 'framer-motion'
import { Bookmark, Heart } from 'lucide-react'
import { pageVariants } from '../lib/animations'
import { useLanguage } from '../hooks/useLanguage'

export function BookmarksPage() {
  const { t } = useLanguage()
  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" className="min-h-screen pt-24 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="text-3xl font-extrabold text-white font-display mb-8 flex items-center gap-3">
          <Bookmark className="w-8 h-8 text-primary-400" />
          {t('nav.bookmarks')}
        </h1>
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center mb-4">
            <Heart className="w-10 h-10 text-slate-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-400 mb-2">No bookmarks yet</h3>
          <p className="text-sm text-slate-600 max-w-sm">
            Sign in and bookmark medicines to save them here for quick access.
          </p>
        </div>
      </div>
    </motion.div>
  )
}
