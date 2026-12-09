import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import PageCapture from '#models/page_capture'
import { createPageCaptureValidator } from '#validators/page_capture'
import { detectProvider } from '#services/provider_detector'

export default class ExtensionCapturesController {
  async ping({ response }: HttpContext) {
    return response.ok({ ok: true })
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(createPageCaptureValidator)
    const parsedDate = payload.capturedAt ? DateTime.fromISO(payload.capturedAt) : null
    const capturedAt = parsedDate?.isValid ? parsedDate.toUTC() : DateTime.utc()

    const provider = detectProvider(payload.url)
    const htmlBytes = Buffer.byteLength(payload.html, 'utf8')

    const capture = await PageCapture.create({
      sourceUrl: payload.url,
      provider,
      pageTitle: payload.pageTitle ?? null,
      rawHtml: payload.html,
      htmlBytes,
      status: 'captured',
      capturedAt,
    })

    return response.created({
      id: capture.id,
      provider: capture.provider,
      status: capture.status,
      htmlBytes: capture.htmlBytes,
    })
  }
}
