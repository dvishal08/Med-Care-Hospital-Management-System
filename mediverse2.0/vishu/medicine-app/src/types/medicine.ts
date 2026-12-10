export type MedicineType =
  | 'tablet'
  | 'capsule'
  | 'syrup'
  | 'injection'
  | 'cream'
  | 'drops'
  | 'inhaler'
  | 'powder'
  | 'gel'

export type PrescriptionType = 'otc' | 'prescription' | 'schedule_h'

export type PregnancySafety = 'safe' | 'caution' | 'unsafe' | 'unknown'

export interface Category {
  id: string
  name: string
  name_ta: string | null
  slug: string
  icon: string | null
  color: string | null
  medicine_count: number
  created_at: string
}

export interface Manufacturer {
  id: string
  name: string
  country: string
  created_at: string
}

export interface Medicine {
  id: string
  name: string
  name_ta: string | null
  generic_name: string | null
  brand_name: string | null
  slug: string
  barcode: string | null
  category_id: string | null
  medicine_type: MedicineType
  prescription_type: PrescriptionType
  description: string | null
  description_ta: string | null
  short_description: string | null
  uses: string[] | null
  uses_ta: string[] | null
  symptoms_treated: string[] | null
  why_prescribed: string | null
  why_prescribed_ta: string | null
  how_it_works: string | null
  how_it_works_ta: string | null
  dosage_adult: string | null
  dosage_child: string | null
  dosage_elderly: string | null
  dosage_frequency: string | null
  before_after_food: string | null
  missed_dose_instructions: string | null
  overdose_warning: string | null
  side_effects: string[] | null
  side_effects_ta: string[] | null
  serious_side_effects: string[] | null
  warnings: string[] | null
  contraindications: string[] | null
  drug_interactions: string[] | null
  min_age_years: number
  pregnancy_safety: PregnancySafety
  breastfeeding_safe: boolean | null
  child_safe: boolean
  driving_safe: boolean
  storage_instructions: string | null
  storage_temp: string | null
  expiry_months: number | null
  price_inr: number | null
  pack_size: string | null
  manufacturer_id: string | null
  is_available: boolean
  image_url: string | null
  is_new: boolean
  is_featured: boolean
  is_trending: boolean
  is_emergency: boolean
  rating: number
  view_count: number
  created_at: string
  updated_at: string
  // Joined fields
  category?: Category
  manufacturer?: Manufacturer
  alternatives?: Medicine[]
  reviews?: Review[]
}

export type MedicineInsert = Omit<Medicine, 'id' | 'created_at' | 'updated_at' | 'view_count' | 'category' | 'manufacturer' | 'alternatives' | 'reviews'>

export interface Review {
  id: string
  user_id: string
  medicine_id: string
  rating: number
  comment: string | null
  created_at: string
  profiles?: {
    username: string | null
    full_name: string | null
    avatar_url: string | null
  }
}

export interface Bookmark {
  id: string
  user_id: string
  medicine_id: string
  created_at: string
  medicines?: Medicine
}

export interface SearchHistory {
  id: string
  user_id: string
  query: string
  created_at: string
}

export interface GetMedicinesOptions {
  page?: number
  limit?: number
  category?: string
  search?: string
  type?: MedicineType
  isNew?: boolean
  isTrending?: boolean
  isFeatured?: boolean
  isEmergency?: boolean
  sortBy?: 'name' | 'price_inr' | 'rating' | 'created_at' | 'updated_at' | 'view_count'
  sortDir?: 'asc' | 'desc'
}

export interface GetMedicinesResult {
  data: Medicine[]
  count: number
}

export interface DrugInteraction {
  drug: string
  severity: 'low' | 'medium' | 'high'
  effect: string
}
