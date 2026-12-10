import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Home, Search, ScanLine, Bookmark, User, Settings, Menu, X, Pill, Bell } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { useAuthStore } from '../../store/authStore'
import { useUIStore } from '../../store/uiStore'
import { cn } from '../../lib/utils'

const navItems = [
  { to: '/', label: 'nav.home', icon: Home },
  { to: '/search', label: 'nav.search', icon: Search },
  { to: '/scanner', label: 'nav.scan', icon: ScanLine },
  { to: '/bookmarks', label: 'nav.bookmarks', icon: Bookmark },
]

export function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { t, lang, toggleLang } = useLanguage()
  const { user, profile } = useAuthStore()
  const { isDark } = useUIStore()
  const [menuOpen, setMenuOpen] = useState(false)

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/'
    return location.pathname.startsWith(path)
  }

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/30 group-hover:shadow-primary/50 transition-shadow">
                <Pill className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="text-base font-extrabold text-white font-display tracking-tight">MediScan</span>
                <div className="text-[10px] text-slate-500 leading-none -mt-0.5">AI Medicine Info</div>
              </div>
            </Link>

            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-1">
              {navItems.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200',
                    isActive(to)
                      ? 'bg-primary/15 text-primary-300 border border-primary/25'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {t(label)}
                </Link>
              ))}
            </div>

            {/* Right side */}
            <div className="flex items-center gap-2">
              {/* Language toggle */}
              <button
                onClick={toggleLang}
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/15 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-all"
              >
                {lang === 'en' ? '🇮🇳 தமிழ்' : '🇬🇧 English'}
              </button>

              {/* Profile / Auth */}
              {user ? (
                <button
                  onClick={() => navigate(profile?.is_admin ? '/admin' : '/profile')}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
                >
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="" className="w-6 h-6 rounded-full" />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                      <User className="w-3.5 h-3.5 text-white" />
                    </div>
                  )}
                  <span className="hidden sm:block text-sm text-white font-medium">
                    {profile?.full_name ?? 'Profile'}
                  </span>
                  {profile?.is_admin && (
                    <Settings className="w-3.5 h-3.5 text-primary-400" />
                  )}
                </button>
              ) : (
                <button
                  onClick={() => navigate('/profile')}
                  className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 border border-primary/20 text-primary-300 text-sm font-medium transition-all"
                >
                  <User className="w-4 h-4" />
                  Sign In
                </button>
              )}

              {/* Mobile menu */}
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="md:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10"
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-white/10 bg-slate-950/95 backdrop-blur-xl"
            >
              <div className="px-4 py-4 space-y-1">
                {navItems.map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                      isActive(to)
                        ? 'bg-primary/15 text-primary-300'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    {t(label)}
                  </Link>
                ))}
                <button
                  onClick={() => { toggleLang(); setMenuOpen(false) }}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-white/5 w-full"
                >
                  {lang === 'en' ? '🇮🇳 தமிழ் Switch' : '🇬🇧 English Switch'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Bottom nav on mobile */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-slate-950/90 backdrop-blur-xl border-t border-white/10 safe-area-inset-bottom">
        <div className="flex items-center justify-around py-2 px-2">
          {navItems.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                'flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-all',
                isActive(to) ? 'text-primary-400' : 'text-slate-500'
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{t(label)}</span>
            </Link>
          ))}
          <Link
            to="/profile"
            className={cn(
              'flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-all',
              isActive('/profile') ? 'text-primary-400' : 'text-slate-500'
            )}
          >
            <User className="w-5 h-5" />
            <span className="text-[10px] font-medium">{t('nav.profile')}</span>
          </Link>
        </div>
      </nav>
    </>
  )
}
