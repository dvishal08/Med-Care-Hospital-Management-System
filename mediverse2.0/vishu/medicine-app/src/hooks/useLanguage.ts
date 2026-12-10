import { useUIStore } from '../store/uiStore'
import enStrings from '../i18n/en.json'
import taStrings from '../i18n/ta.json'

type StringKeys = typeof enStrings

function getNestedValue(obj: Record<string, unknown>, path: string): string {
  const keys = path.split('.')
  let current: unknown = obj
  for (const key of keys) {
    if (typeof current !== 'object' || current === null) return path
    current = (current as Record<string, unknown>)[key]
  }
  return typeof current === 'string' ? current : path
}

export function useLanguage() {
  const { lang, toggleLang, setLang } = useUIStore()
  const isTamil = lang === 'ta'

  const t = (key: string): string => {
    const strings = lang === 'ta' ? taStrings : enStrings
    return getNestedValue(strings as unknown as Record<string, unknown>, key) || key
  }

  const tMed = (en: string | null | undefined, ta: string | null | undefined): string => {
    if (lang === 'ta' && ta) return ta
    return en ?? ''
  }

  return { lang, isTamil, toggleLang, setLang, t, tMed }
}
