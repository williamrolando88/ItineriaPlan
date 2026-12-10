import { browser } from 'wxt/browser'
import { addPageToDraft, captureTabHtml, flashBadgeError, loadDraft, syncBadge } from '@/src/lib/draft'

const CAPTURE_COMMAND = 'capture-to-group'

function isCapturableUrl(url?: string): boolean {
  return Boolean(url && (url.startsWith('http://') || url.startsWith('https://')))
}

export default defineBackground(() => {
  const restoreBadge = async () => {
    const draft = await loadDraft()
    await syncBadge(draft?.pages.length ?? 0)
  }

  browser.runtime.onInstalled.addListener(() => {
    void restoreBadge()
  })

  browser.runtime.onStartup.addListener(() => {
    void restoreBadge()
  })

  browser.commands.onCommand.addListener((command) => {
    if (command !== CAPTURE_COMMAND) return

    void (async () => {
      const previous = await loadDraft()
      const previousCount = previous?.pages.length ?? 0

      try {
        const [activeTab] = await browser.tabs.query({ active: true, currentWindow: true })
        if (!activeTab?.id || !isCapturableUrl(activeTab.url)) {
          await flashBadgeError(previousCount)
          return
        }

        const payload = await captureTabHtml(activeTab.id)
        if (!payload) {
          await flashBadgeError(previousCount)
          return
        }

        await addPageToDraft(payload, 'LODGING')
      } catch {
        await flashBadgeError(previousCount)
      }
    })()
  })
})
