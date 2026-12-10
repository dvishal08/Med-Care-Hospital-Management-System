import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { AIChatbot } from './components/ai/AIChatbot'
import { ToastContainer } from './components/ui/Toast'
import { HomePage } from './pages/HomePage'
import { SearchPage } from './pages/SearchPage'
import { MedicineDetailPage } from './pages/MedicineDetailPage'
import { ScannerPage } from './pages/ScannerPage'
import { CategoryPage } from './pages/CategoryPage'
import { BookmarksPage } from './pages/BookmarksPage'
import { ProfilePage } from './pages/ProfilePage'
import { AdminPage } from './pages/AdminPage'
import { supabase } from './services/supabase'
import { useAuthStore } from './store/authStore'
import { useUIStore } from './store/uiStore'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    },
  },
})

function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setUser, fetchProfile, setInitialized } = useAuthStore()
  const { isDark } = useUIStore()

  useEffect(() => {
    // Apply dark mode
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email ?? null })
        fetchProfile(session.user.id)
      }
      setInitialized(true)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email ?? null })
        fetchProfile(session.user.id)
      } else {
        setUser(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [setUser, fetchProfile, setInitialized])

  return <>{children}</>
}

function AppRoutes() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/medicine/:slug" element={<MedicineDetailPage />} />
        <Route path="/scanner" element={<ScannerPage />} />
        <Route path="/category/:slug" element={<CategoryPage />} />
        <Route path="/bookmarks" element={<BookmarksPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <div className="min-h-screen bg-slate-950 text-white">
            <Navbar />
            <main>
              <AppRoutes />
            </main>
            <Footer />
            <AIChatbot />
            <ToastContainer />
          </div>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
