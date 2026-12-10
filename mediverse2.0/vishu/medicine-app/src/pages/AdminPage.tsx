import { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Edit, Trash2, Eye, Package, Activity, Users } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useMedicines, useCategories } from '../hooks/useMedicines'
import { deleteMedicine } from '../services/medicineService'
import { Button } from '../components/ui/Button'
import { pageVariants } from '../lib/animations'
import { formatPrice } from '../lib/utils'
import { useNavigate } from 'react-router-dom'

export function AdminPage() {
  const { profile } = useAuthStore()
  const navigate = useNavigate()
  const { data, isLoading, refetch } = useMedicines({ limit: 50, sortBy: 'created_at', sortDir: 'desc' })
  const { data: categories = [] } = useCategories()
  const [deletingId, setDeletingId] = useState<string | null>(null)

  if (!profile?.is_admin) {
    return (
      <div className="min-h-screen pt-24 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-xl font-bold text-white mb-2">Admin Access Only</h2>
          <p className="text-slate-400 mb-6">Set is_admin = true in your Supabase profiles table.</p>
          <Button onClick={() => navigate('/')}>Go Home</Button>
        </div>
      </div>
    )
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this medicine?')) return
    setDeletingId(id)
    try {
      await deleteMedicine(id)
      await refetch()
    } catch (err) {
      console.error(err)
    } finally {
      setDeletingId(null)
    }
  }

  const stats = [
    { icon: Package, label: 'Total Medicines', value: data?.count ?? 0, color: 'text-primary-400' },
    { icon: Activity, label: 'Categories', value: categories.length, color: 'text-emerald-400' },
    { icon: Eye, label: 'Featured', value: data?.data.filter(m => m.is_featured).length ?? 0, color: 'text-amber-400' },
    { icon: Users, label: 'Emergency', value: data?.data.filter(m => m.is_emergency).length ?? 0, color: 'text-red-400' },
  ]

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" className="min-h-screen pt-20 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-extrabold text-white font-display">Admin Panel</h1>
            <p className="text-slate-400 text-sm mt-1">Manage medicines and database</p>
          </div>
          <Button variant="primary">
            <Plus className="w-4 h-4" />
            Add Medicine
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {stats.map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="bg-slate-900/60 border border-white/10 rounded-2xl p-5">
              <Icon className={`w-7 h-7 ${color} mb-3`} />
              <p className="text-2xl font-extrabold text-white">{value}</p>
              <p className="text-xs text-slate-500">{label}</p>
            </div>
          ))}
        </div>

        {/* Medicines table */}
        <div className="bg-slate-900/60 border border-white/10 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Medicine Database</h2>
            <p className="text-sm text-slate-500">{data?.count ?? 0} total</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  {['Name', 'Category', 'Type', 'Price', 'Rating', 'Flags', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {isLoading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-slate-500">Loading...</td></tr>
                ) : data?.data.map(medicine => (
                  <tr key={medicine.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-white">{medicine.name}</p>
                        <p className="text-xs text-slate-500">{medicine.generic_name}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-400">{medicine.category?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-sm text-slate-400">{medicine.medicine_type}</td>
                    <td className="px-4 py-3 text-sm text-slate-300">{formatPrice(medicine.price_inr)}</td>
                    <td className="px-4 py-3 text-sm text-amber-400">{medicine.rating.toFixed(1)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 flex-wrap">
                        {medicine.is_new && <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400">NEW</span>}
                        {medicine.is_trending && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400">TREND</span>}
                        {medicine.is_emergency && <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-400">EMER</span>}
                        {medicine.is_featured && <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-400">FEAT</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => navigate(`/medicine/${medicine.slug}`)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-primary-400 hover:bg-primary/10"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-amber-500/10">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(medicine.id)}
                          disabled={deletingId === medicine.id}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
