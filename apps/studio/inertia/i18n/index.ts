import { es } from './es'

export const DEFAULT_LOCALE = 'es' as const
export type Locale = typeof DEFAULT_LOCALE
export type StudioCopy = typeof es

const DICTIONARIES: Record<Locale, StudioCopy> = {
  es,
}

export function getCopy(locale: Locale = DEFAULT_LOCALE): StudioCopy {
  return DICTIONARIES[locale]
}
