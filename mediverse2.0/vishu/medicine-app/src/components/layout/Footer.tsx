import { Link } from 'react-router-dom'
import { Pill, Heart, Github, ExternalLink } from 'lucide-react'

export function Footer() {
  return (
    <footer className="bg-slate-950 border-t border-white/10 pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <Pill className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="text-base font-extrabold text-white font-display">MediScan</span>
                <div className="text-[10px] text-slate-500">AI Medicine Information</div>
              </div>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed max-w-sm">
              AI-powered medicine information platform providing accurate, bilingual (Tamil & English) medicine details to help patients make informed health decisions.
            </p>
            <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
              <p className="text-xs text-amber-400">
                ⚠️ For informational purposes only. Always consult a qualified healthcare professional before taking any medicine.
              </p>
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-sm font-bold text-white mb-4 font-display">Quick Links</h4>
            <ul className="space-y-2.5">
              {[
                { to: '/', label: 'Home' },
                { to: '/search', label: 'Search Medicines' },
                { to: '/scanner', label: 'Scan Medicine' },
                { to: '/bookmarks', label: 'My Bookmarks' },
              ].map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="text-sm text-slate-500 hover:text-primary-400 transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h4 className="text-sm font-bold text-white mb-4 font-display">Categories</h4>
            <ul className="space-y-2.5">
              {[
                { to: '/category/fever', label: 'Fever' },
                { to: '/category/pain-relief', label: 'Pain Relief' },
                { to: '/category/antibiotics', label: 'Antibiotics' },
                { to: '/category/vitamins', label: 'Vitamins' },
                { to: '/category/emergency', label: 'Emergency' },
              ].map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="text-sm text-slate-500 hover:text-primary-400 transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-600">
            © 2024 MediScan. Built with{' '}
            <Heart className="inline w-3 h-3 text-red-500" /> for healthcare information accessibility.
          </p>
          <div className="flex items-center gap-4">
            <span className="text-xs text-slate-600">React + Vite + Supabase + Claude AI</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
