import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

const normalizeRole = (role) => (role === 'Driver' ? 'Ambulance Driver' : role)

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      role: null, // 'Patient', 'Doctor', 'Nurse', 'Ambulance Driver', 'Admin', 'Family'
      token: null,
      refreshToken: null,
      profile: null,
      isAuthenticated: false,
      login: (userData, token, role, profileData = null, refreshToken = null) => {
        const normalizedRole = normalizeRole(role);
        // Sync user session to Supabase client only when configured and valid tokens exist
        if (isSupabaseConfigured && token && refreshToken) {
          supabase.auth.setSession({ access_token: token, refresh_token: refreshToken })
            .catch(err => console.error('Failed to set Supabase session on login:', err));
        }
        return set({
          user: userData,
          token,
          refreshToken: refreshToken || null,
          role: normalizedRole,
          profile: profileData,
          isAuthenticated: Boolean(token && userData && normalizedRole),
        });
      },
      setTokens: (token, refreshToken = null) => {
        if (isSupabaseConfigured && token && refreshToken) {
          supabase.auth.setSession({ access_token: token, refresh_token: refreshToken })
            .catch(err => console.error('Failed to sync refreshed Supabase session:', err));
        }
        return set((state) => ({
          token,
          refreshToken: refreshToken ?? state.refreshToken,
        }));
      },
      logout: () => {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem('google_auth_role');
        }
        // Clear session on Supabase client
        if (isSupabaseConfigured) {
          supabase.auth.signOut()
            .catch(err => console.error('Failed to sign out from Supabase:', err));
        }
        return set({
          user: null,
          role: null,
          token: null,
          refreshToken: null,
          profile: null,
          isAuthenticated: false,
        });
      },
      updateProfile: (profileUpdates) =>
        set((state) => ({
          profile: state.profile ? { ...state.profile, ...profileUpdates } : profileUpdates,
        })),
    }),
    {
      name: 'thani-auth-storage',
    }
  )
)

