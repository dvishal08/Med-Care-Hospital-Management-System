export interface UserProfile {
  id: string
  username: string | null
  full_name: string | null
  avatar_url: string | null
  language: 'en' | 'ta'
  dark_mode: boolean
  is_admin: boolean
  created_at: string
}

export interface AuthUser {
  id: string
  email: string | null
  profile: UserProfile | null
}
