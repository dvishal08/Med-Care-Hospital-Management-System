import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Filter, SortAsc } from 'lucide-react'
import { useMedicines, useCategories } from '../hooks/useMedicines'
import { MedicineGrid } from '../components/medicine/MedicineGrid'
import { SearchBar } from '../components/home/SearchBar'
import { pageVariants } from '../lib/animations'
import type { GetMedicinesOptions } from '../types/medicine'
import { useLanguage } from '../hooks/useLanguage'

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { t } = useLanguage()
  const [options, setOptions] = useState<GetMedicinesOptions>({
    search: searchParams.get('q') ?? '',
    sortBy: 'view_count',
    sortDir: 'desc',
    limit: 20,
    page: 1,
  })

  useEffect(() => {
    setOptions(prev => ({ ...prev, search: searchParams.get('q') ?? '' }))
  }, [searchParams])

  const { data, isLoading } = useMedicines(options)
  const { data: categories = [] } = useCategories()

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" className="min-h-screen pt-20 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="py-10">
          <h1 className="text-3xl font-extrabold text-white font-display mb-6">
            {options.search ? `Results for "${options.search}"` : 'All Medicines'}
          </h1>
          <SearchBar />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-8">
          <select
            value={options.category ?? ''}
            onChange={e => setOptions(prev => ({ ...prev, category: e.target.value || undefined, page: 1 }))}
            className="bg-slate-800 border border-white/15 text-slate-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/50"
          >
            <option value="">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </select>

          <select
            value={options.sortBy ?? 'view_count'}
            onChange={e => setOptions(prev => ({ ...prev, sortBy: e.target.value as GetMedicinesOptions['sortBy'], page: 1 }))}
            className="bg-slate-800 border border-white/15 text-slate-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/50"
          >
            <option value="view_count">Most Popular</option>
            <option value="rating">Highest Rated</option>
            <option value="price_inr">Price</option>
            <option value="name">Name (A-Z)</option>
            <option value="created_at">Newest</option>
            <option value="updated_at">Recently Updated</option>
          </select>

          <button
            onClick={() => setOptions(prev => ({ ...prev, sortDir: prev.sortDir === 'asc' ? 'desc' : 'asc' }))}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 border border-white/15 text-slate-300 rounded-xl text-sm hover:bg-slate-700 transition-colors"
          >
            <SortAsc className="w-4 h-4" />
            {options.sortDir === 'asc' ? 'Ascending' : 'Descending'}
          </button>

          {['otc', 'prescription'].map(type => (
            <button
              key={type}
              onClick={() => setOptions(prev => ({ ...prev, type: prev.type === type ? undefined : type as GetMedicinesOptions['type'] }))}
              className={`px-4 py-2.5 rounded-xl text-sm border transition-colors ${
                options.type === type ? 'bg-primary/20 border-primary/30 text-primary-300' : 'bg-slate-800 border-white/15 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {type.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Results count */}
        {data && (
          <p className="text-sm text-slate-500 mb-6">
            Showing {data.data.length} of {data.count} medicines
          </p>
        )}

        <MedicineGrid medicines={data?.data ?? []} isLoading={isLoading} />
      </div>
    </motion.div>
  )
}
