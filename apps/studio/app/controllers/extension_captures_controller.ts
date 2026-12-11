import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import Capture from '#models/capture'
import CaptureRawPage from '#models/capture_raw_page'
import { createPageCaptureValidator } from '#validators/page_capture'
import { detectProvider } from '#services/provider_detector'
import { canAutoProcess, processCapture } from '#services/capture_processor'

function parseCapturedAt(raw?: string | null): DateTime {
  if (!raw) return DateTime.utc()
  const parsed = DateTime.fromISO(raw)
  return parsed.isValid ? parsed.toUTC() : DateTime.utc()
}

export default class ExtensionCapturesController {
  async ping({ response }: HttpContext) {
    return response.ok({ ok: true })
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(createPageCaptureValidator)
    const captureType = payload.captureType ?? 'LODGING'

    const normalizedPages = payload.pages.map((page, index) => ({
      position: index + 1,
      sourceUrl: page.url,
      pageTitle: page.pageTitle ?? null,
      rawHtml: page.html,
      htmlBytes: Buffer.byteLength(page.html, 'utf8'),
      capturedAt: parseCapturedAt(page.capturedAt),
    }))

    const firstPage = normalizedPages[0]
    const provider = detectProvider(firstPage.sourceUrl)
    const totalHtmlBytes = normalizedPages.reduce((sum, page) => sum + page.htmlBytes, 0)

    let capture = await db.transaction(async (trx) => {
      const created = await Capture.create(
        {
          captureType,
          sourceUrl: firstPage.sourceUrl,
          provider,
          pageTitle: firstPage.pageTitle,
          status: 'captured',
          capturedAt: firstPage.capturedAt,
        },
        { client: trx }
      )

      await CaptureRawPage.createMany(
        normalizedPages.map((page) => ({
          captureId: created.id,
          ...page,
        })),
        { client: trx }
      )

      return created
    })

    if (canAutoProcess(capture)) {
      capture = await processCapture(capture.id)
    }

    return response.created({
      id: capture.id,
      captureType: capture.captureType,
      provider: capture.provider,
      status: capture.status,
      htmlBytes: totalHtmlBytes,
      pagesCount: normalizedPages.length,
    })
  }
}
