import { useState } from 'react'
import { motion } from 'framer-motion'
import { User, Mail, Lock, Globe, LogOut, Moon, Sun } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useUIStore } from '../store/uiStore'
import { supabase } from '../services/supabase'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { pageVariants } from '../lib/animations'
import { useLanguage } from '../hooks/useLanguage'

export function ProfilePage() {
  const { user, profile, signOut } = useAuthStore()
  const { isDark, toggleDark } = useUIStore()
  const { t, lang, toggleLang } = useLanguage()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setMessage('')
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        setMessage('Check your email for the confirmation link!')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" className="min-h-screen pt-24 pb-24">
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-10">
        {user ? (
          <div className="space-y-6">
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center mx-auto mb-4">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="" className="w-20 h-20 rounded-full" />
                ) : (
                  <User className="w-10 h-10 text-white" />
                )}
              </div>
              <h2 className="text-xl font-bold text-white mb-1">{profile?.full_name ?? 'User'}</h2>
              <p className="text-slate-400 text-sm">{user.email}</p>
              {profile?.is_admin && (
                <span className="mt-2 inline-block px-3 py-1 rounded-full bg-primary/20 text-primary-300 text-xs font-bold border border-primary/30">
                  ADMIN
                </span>
              )}
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 space-y-4">
              <button
                onClick={toggleDark}
                className="flex items-center justify-between w-full p-3 rounded-xl hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {isDark ? <Moon className="w-5 h-5 text-primary-400" /> : <Sun className="w-5 h-5 text-amber-400" />}
                  <span className="text-sm text-white">{t('common.dark_mode')}</span>
                </div>
                <div className={`w-10 h-5 rounded-full transition-colors ${isDark ? 'bg-primary' : 'bg-slate-600'}`}>
                  <div className={`w-5 h-5 rounded-full bg-white transition-transform ${isDark ? 'translate-x-5' : ''}`} />
                </div>
              </button>

              <button
                onClick={toggleLang}
                className="flex items-center justify-between w-full p-3 rounded-xl hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Globe className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm text-white">Language</span>
                </div>
                <span className="text-sm text-slate-400">{lang === 'en' ? 'English → தமிழ்' : 'தமிழ் → English'}</span>
              </button>
            </div>

            <Button variant="danger" onClick={signOut} className="w-full">
              <LogOut className="w-4 h-4" />
              {t('auth.sign_out')}
            </Button>
          </div>
        ) : (
          <div>
            <h1 className="text-3xl font-extrabold text-white font-display mb-8 text-center">
              {isSignUp ? t('auth.sign_up') : t('auth.sign_in')}
            </h1>
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-8">
              <form onSubmit={handleAuth} className="space-y-5">
                <Input
                  label={t('auth.email')}
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4" />}
                  placeholder="you@example.com"
                  required
                />
                <Input
                  label={t('auth.password')}
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  leftIcon={<Lock className="w-4 h-4" />}
                  placeholder="••••••••"
                  required
                />
                {message && (
                  <p className={`text-sm ${message.includes('Check') ? 'text-emerald-400' : 'text-red-400'}`}>
                    {message}
                  </p>
                )}
                <Button type="submit" variant="primary" className="w-full" isLoading={isLoading} size="lg">
                  {isSignUp ? t('auth.creating_account') : t('auth.sign_in')}
                </Button>
              </form>

              <div className="mt-4 text-center">
                <p className="text-sm text-slate-400">
                  {isSignUp ? 'Already have an account?' : "Don't have an account?"}
                  <button onClick={() => setIsSignUp(!isSignUp)} className="ml-1 text-primary-400 hover:text-primary-300 font-medium">
                    {isSignUp ? t('auth.sign_in') : t('auth.sign_up')}
                  </button>
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
