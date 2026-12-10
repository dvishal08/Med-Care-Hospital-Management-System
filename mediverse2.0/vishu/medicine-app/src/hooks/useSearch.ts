import { useState, useCallback, useRef } from 'react'
import { searchMedicines } from '../services/medicineService'
import type { Medicine } from '../types/medicine'
import { debounce } from '../lib/utils'

export function useSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Medicine[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  const debouncedSearch = useRef(
    debounce(async (q: string) => {
      if (!q.trim()) { setResults([]); setIsLoading(false); return }
      setIsLoading(true)
      try {
        const data = await searchMedicines(q)
        setResults(data)
      } catch {
        setResults([])
      } finally {
        setIsLoading(false)
      }
    }, 300)
  ).current

  const handleChange = useCallback((value: string) => {
    setQuery(value)
    setIsOpen(true)
    debouncedSearch(value)
  }, [debouncedSearch])

  const clear = useCallback(() => {
    setQuery('')
    setResults([])
    setIsOpen(false)
  }, [])

  return { query, results, isLoading, isOpen, setIsOpen, handleChange, clear }
}
