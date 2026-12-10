import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UIState {
  lang: 'en' | 'ta'
  isDark: boolean
  isChatOpen: boolean
  isVoiceReaderActive: boolean
  voiceReaderText: string
  toasts: Toast[]
  setLang: (lang: 'en' | 'ta') => void
  toggleLang: () => void
  setDark: (isDark: boolean) => void
  toggleDark: () => void
  setChatOpen: (open: boolean) => void
  setVoiceReaderActive: (active: boolean, text?: string) => void
  addToast: (toast: Omit<Toast, 'id'>) => void
  removeToast: (id: string) => void
}

export interface Toast {
  id: string
  type: 'success' | 'error' | 'info' | 'warning'
  title: string
  message?: string
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      lang: 'en',
      isDark: true,
      isChatOpen: false,
      isVoiceReaderActive: false,
      voiceReaderText: '',
      toasts: [],

      setLang: (lang) => set({ lang }),
      toggleLang: () => set({ lang: get().lang === 'en' ? 'ta' : 'en' }),
      setDark: (isDark) => {
        set({ isDark })
        document.documentElement.classList.toggle('dark', isDark)
      },
      toggleDark: () => {
        const next = !get().isDark
        set({ isDark: next })
        document.documentElement.classList.toggle('dark', next)
      },
      setChatOpen: (isChatOpen) => set({ isChatOpen }),
      setVoiceReaderActive: (isVoiceReaderActive, text = '') => set({ isVoiceReaderActive, voiceReaderText: text }),

      addToast: (toast) => {
        const id = Math.random().toString(36).slice(2)
        set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }))
        setTimeout(() => {
          set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }))
        }, 4000)
      },
      removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: 'ui-storage',
      partialize: (state) => ({ lang: state.lang, isDark: state.isDark }),
    }
  )
)
