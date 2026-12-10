import { browser } from 'wxt/browser'
import { extractCleanHtml, type CleanHtmlResult } from './clean_html'

export const DRAFT_STORAGE_KEY = 'itineriaplan_clipper_draft'
const BADGE_COLOR = '#306349'
const BADGE_ERROR_COLOR = '#b91c1c'

export type CaptureType = 'LODGING' | 'OTHER'

export type CaptureDraft = {
  captureType: CaptureType
  pages: CleanHtmlResult[]
}

export async function syncBadge(count: number): Promise<void> {
  if (!browser.action) return
  if (count > 0) {
    await browser.action.setBadgeBackgroundColor({ color: BADGE_COLOR })
    await browser.action.setBadgeText({ text: String(count) })
  } else {
    await browser.action.setBadgeText({ text: '' })
  }
}

export async function flashBadgeError(fallbackCount: number): Promise<void> {
  if (!browser.action) return
  await browser.action.setBadgeBackgroundColor({ color: BADGE_ERROR_COLOR })
  await browser.action.setBadgeText({ text: '!' })
  setTimeout(() => {
    void syncBadge(fallbackCount)
  }, 1500)
}

export async function loadDraft(): Promise<CaptureDraft | null> {
  const stored = await browser.storage.local.get(DRAFT_STORAGE_KEY)
  const raw = stored[DRAFT_STORAGE_KEY] as CaptureDraft | undefined
  if (!raw || !Array.isArray(raw.pages) || raw.pages.length === 0) {
    return null
  }
  return {
    captureType: raw.captureType === 'OTHER' ? 'OTHER' : 'LODGING',
    pages: raw.pages,
  }
}

export async function addPageToDraft(
  page: CleanHtmlResult,
  captureType: CaptureType = 'LODGING'
): Promise<CaptureDraft> {
  const current = await loadDraft()
  const next: CaptureDraft = current
    ? { ...current, pages: [...current.pages, page] }
    : { captureType, pages: [page] }

  await browser.storage.local.set({ [DRAFT_STORAGE_KEY]: next })
  await syncBadge(next.pages.length)
  return next
}

export async function removePageFromDraft(index: number): Promise<CaptureDraft | null> {
  const current = await loadDraft()
  if (!current) return null

  const pages = current.pages.filter((_, i) => i !== index)
  if (pages.length === 0) {
    await clearDraft()
    return null
  }

  const next: CaptureDraft = { ...current, pages }
  await browser.storage.local.set({ [DRAFT_STORAGE_KEY]: next })
  await syncBadge(next.pages.length)
  return next
}

export async function clearDraft(): Promise<void> {
  await browser.storage.local.remove(DRAFT_STORAGE_KEY)
  await syncBadge(0)
}

export async function captureTabHtml(tabId: number): Promise<CleanHtmlResult | null> {
  const [injection] = await browser.scripting.executeScript({
    target: { tabId },
    func: extractCleanHtml,
  })
  const payload = injection?.result
  return payload?.html ? payload : null
}
