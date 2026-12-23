import { createClient } from '@supabase/supabase-js'

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const rawSupabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

export const isSupabaseConfigured = Boolean(
  rawSupabaseUrl &&
  rawSupabaseAnonKey &&
  !rawSupabaseUrl.includes('placeholder') &&
  !rawSupabaseAnonKey.includes('placeholder')
)

const supabaseUrl = isSupabaseConfigured ? rawSupabaseUrl : 'https://placeholder-url.supabase.co'
const supabaseAnonKey = isSupabaseConfigured ? rawSupabaseAnonKey : 'placeholder-anon-key'

const client = createClient(supabaseUrl, supabaseAnonKey)

if (!isSupabaseConfigured) {
  const noopChannel = {
    on() { return this },
    subscribe() { return this },
    send() { return Promise.resolve('ok') },
    unsubscribe() { return Promise.resolve('ok') },
  }
  client.channel = () => noopChannel
  client.removeChannel = () => Promise.resolve('ok')
}

export const supabase = client

// Pre-load session from local storage only when Supabase is properly configured and both tokens exist
if (isSupabaseConfigured && typeof window !== 'undefined' && window.localStorage) {
  try {
    const hasStorage = window.localStorage.getItem('thani-auth-storage');
    if (hasStorage) {
      const parsed = JSON.parse(hasStorage);
      const token = parsed.state?.token;
      const refreshToken = parsed.state?.refreshToken;
      if (token && refreshToken && !token.startsWith('dev-mock') && token !== 'placeholder-token') {
        supabase.auth.setSession({ access_token: token, refresh_token: refreshToken })
          .catch(err => console.error('Failed to pre-load supabase session:', err));
      }
    }
  } catch (e) {
    console.error('Failed to parse auth storage for Supabase session:', e);
  }
}

