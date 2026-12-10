import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder-url.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-anon-key'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Pre-load session from local storage if it exists to ensure real-time subscriptions have correct RLS permissions immediately
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    const hasStorage = window.localStorage.getItem('thani-auth-storage');
    if (hasStorage) {
      const parsed = JSON.parse(hasStorage);
      const token = parsed.state?.token;
      if (token && !token.startsWith('dev-mock') && token !== 'placeholder-token') {
        supabase.auth.setSession({ access_token: token, refresh_token: token })
          .then(() => console.log('Supabase session pre-loaded successfully'))
          .catch(err => console.error('Failed to pre-load supabase session:', err));
      }
    }
  } catch (e) {
    console.error('Failed to parse auth storage for Supabase session:', e);
  }
}

