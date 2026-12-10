import { useQuery } from '@tanstack/react-query'
import * as medicineService from '../services/medicineService'
import type { GetMedicinesOptions } from '../types/medicine'

export function useMedicines(options: GetMedicinesOptions = {}) {
  return useQuery({
    queryKey: ['medicines', options],
    queryFn: () => medicineService.getMedicines(options),
    staleTime: 5 * 60 * 1000,
  })
}

export function useMedicine(slug: string) {
  return useQuery({
    queryKey: ['medicine', slug],
    queryFn: () => medicineService.getMedicineBySlug(slug),
    staleTime: 10 * 60 * 1000,
    enabled: !!slug,
  })
}

export function usePopularMedicines(limit = 10) {
  return useQuery({
    queryKey: ['medicines', 'popular', limit],
    queryFn: () => medicineService.getPopularMedicines(limit),
    staleTime: 10 * 60 * 1000,
  })
}

export function useTrendingMedicines(limit = 10) {
  return useQuery({
    queryKey: ['medicines', 'trending', limit],
    queryFn: () => medicineService.getTrending(limit),
    staleTime: 10 * 60 * 1000,
  })
}

export function useFeaturedMedicines(limit = 6) {
  return useQuery({
    queryKey: ['medicines', 'featured', limit],
    queryFn: () => medicineService.getFeatured(limit),
    staleTime: 10 * 60 * 1000,
  })
}

export function useEmergencyMedicines(limit = 10) {
  return useQuery({
    queryKey: ['medicines', 'emergency', limit],
    queryFn: () => medicineService.getEmergencyMedicines(limit),
    staleTime: 10 * 60 * 1000,
  })
}

export function useNewlyAdded(limit = 10) {
  return useQuery({
    queryKey: ['medicines', 'new', limit],
    queryFn: () => medicineService.getNewlyAdded(limit),
    staleTime: 10 * 60 * 1000,
  })
}

export function useRecentlyUpdated(limit = 10) {
  return useQuery({
    queryKey: ['medicines', 'updated', limit],
    queryFn: () => medicineService.getRecentlyUpdated(limit),
    staleTime: 10 * 60 * 1000,
  })
}

export function useCategoryMedicines(categorySlug: string, limit = 20) {
  return useQuery({
    queryKey: ['medicines', 'category', categorySlug, limit],
    queryFn: () => medicineService.getByCategory(categorySlug, limit),
    staleTime: 10 * 60 * 1000,
    enabled: !!categorySlug,
  })
}

export function useRelatedMedicines(categoryId: string, excludeId: string) {
  return useQuery({
    queryKey: ['medicines', 'related', categoryId, excludeId],
    queryFn: () => medicineService.getRelatedMedicines(categoryId, excludeId),
    staleTime: 10 * 60 * 1000,
    enabled: !!categoryId && !!excludeId,
  })
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => medicineService.getAllCategories(),
    staleTime: 60 * 60 * 1000,
  })
}
