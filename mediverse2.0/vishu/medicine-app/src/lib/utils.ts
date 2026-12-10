import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(price: number | null): string {
  if (price === null) return 'Price not available'
  return `₹${price.toFixed(2)}`
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function timeAgo(dateString: string): string {
  const now = new Date()
  const date = new Date(dateString)
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`
  return `${Math.floor(diffDays / 365)} years ago`
}

export function isUpdatedRecently(dateString: string, days = 7): boolean {
  const now = new Date()
  const date = new Date(dateString)
  const diffMs = now.getTime() - date.getTime()
  const diffDays = diffMs / (1000 * 60 * 60 * 24)
  return diffDays <= days
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .trim()
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trim() + '...'
}

export function getMedicineTypeIcon(type: string): string {
  const icons: Record<string, string> = {
    tablet: '💊',
    capsule: '💊',
    syrup: '🍶',
    injection: '💉',
    cream: '🧴',
    drops: '💧',
    inhaler: '🫁',
    powder: '🫙',
    gel: '🧴',
  }
  return icons[type] ?? '💊'
}

export function getPrescriptionTypeLabel(type: string): { label: string; color: string } {
  const labels: Record<string, { label: string; color: string }> = {
    otc: { label: 'OTC', color: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' },
    prescription: { label: 'Rx', color: 'text-amber-400 bg-amber-400/10 border-amber-400/20' },
    schedule_h: { label: 'Sch.H', color: 'text-red-400 bg-red-400/10 border-red-400/20' },
  }
  return labels[type] ?? { label: type, color: 'text-slate-400 bg-slate-400/10 border-slate-400/20' }
}

export function getPregnancySafetyInfo(safety: string): { icon: string; label: string; color: string } {
  const info: Record<string, { icon: string; label: string; color: string }> = {
    safe: { icon: '✅', label: 'Generally Safe', color: 'text-emerald-400' },
    caution: { icon: '⚠️', label: 'Use with Caution', color: 'text-amber-400' },
    unsafe: { icon: '❌', label: 'Avoid', color: 'text-red-400' },
    unknown: { icon: '❓', label: 'Consult Doctor', color: 'text-slate-400' },
  }
  return info[safety] ?? { icon: '❓', label: 'Unknown', color: 'text-slate-400' }
}

export function debounce<T extends (...args: Parameters<T>) => ReturnType<T>>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}
