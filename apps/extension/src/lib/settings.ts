import { browser } from 'wxt/browser'

export const DEFAULT_STUDIO_URL = 'https://studio.itineriaplan.com'
const STORAGE_KEY = 'itineriaplan_clipper_settings'

export type ExtensionSettings = {
  studioUrl: string
  apiKey: string
}

export function normalizeStudioUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '')
  return trimmed || DEFAULT_STUDIO_URL
}

export async function loadSettings(): Promise<ExtensionSettings> {
  const stored = await browser.storage.local.get(STORAGE_KEY)
  const raw = stored[STORAGE_KEY] as Partial<ExtensionSettings> | undefined
  return {
    studioUrl: normalizeStudioUrl(raw?.studioUrl ?? DEFAULT_STUDIO_URL),
    apiKey: (raw?.apiKey ?? '').trim(),
  }
}

export async function saveSettings(settings: ExtensionSettings): Promise<ExtensionSettings> {
  const normalized: ExtensionSettings = {
    studioUrl: normalizeStudioUrl(settings.studioUrl),
    apiKey: settings.apiKey.trim(),
  }
  await browser.storage.local.set({ [STORAGE_KEY]: normalized })
  return normalized
}
