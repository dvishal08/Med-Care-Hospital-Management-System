import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { supabase } from '../lib/supabase'

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      role: null, // 'Patient', 'Doctor', 'Nurse', 'Ambulance Driver', 'Admin', 'Family'
      token: null,
      profile: null,
      isAuthenticated: false,
      login: (userData, token, role, profileData = null) => {
        // Sync user session to Supabase client only for real Supabase JWTs
        if (token && !token.startsWith('dev-mock') && token !== 'placeholder-token') {
          supabase.auth.setSession({ access_token: token, refresh_token: token })
            .catch(err => console.error('Failed to set Supabase session on login:', err));
        }
        return set({ user: userData, token, role, profile: profileData, isAuthenticated: true });
      },
      logout: () => {
        // Clear session on Supabase client
        supabase.auth.signOut()
          .catch(err => console.error('Failed to sign out from Supabase:', err));
        return set({ user: null, role: null, token: null, profile: null, isAuthenticated: false });
      },
      updateProfile: (profileUpdates) => 
        set((state) => ({ 
          profile: state.profile ? { ...state.profile, ...profileUpdates } : profileUpdates 
        })),
    }),
    {
      name: 'thani-auth-storage',
    }
  )
)

