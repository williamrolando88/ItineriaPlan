import type { HttpContext } from '@adonisjs/core/http'
import PageCapture from '#models/page_capture'

const RAW_PREVIEW_CHAR_LIMIT = 120_000

export default class CapturesController {
  async index({ inertia }: HttpContext) {
    const captures = await PageCapture.query()
      .select(
        'id',
        'sourceUrl',
        'provider',
        'pageTitle',
        'htmlBytes',
        'status',
        'capturedAt',
        'createdAt'
      )
      .orderBy('createdAt', 'desc')
      .limit(50)

    return inertia.render('captures/index', {
      captures: captures.map((capture) => ({
        id: capture.id,
        sourceUrl: capture.sourceUrl,
        provider: capture.provider,
        pageTitle: capture.pageTitle,
        htmlBytes: capture.htmlBytes,
        status: capture.status,
        capturedAt: capture.capturedAt.toISO()!,
        createdAt: capture.createdAt.toISO()!,
      })),
    })
  }

  async show({ params, inertia }: HttpContext) {
    const capture = await PageCapture.findOrFail(params.id)

    return inertia.render('captures/show', {
      capture: {
        id: capture.id,
        sourceUrl: capture.sourceUrl,
        provider: capture.provider,
        pageTitle: capture.pageTitle,
        htmlBytes: capture.htmlBytes,
        status: capture.status,
        capturedAt: capture.capturedAt.toISO()!,
        processedAt: capture.processedAt?.toISO() ?? null,
        createdAt: capture.createdAt.toISO()!,
        rawHtmlPreview: capture.rawHtml.slice(0, RAW_PREVIEW_CHAR_LIMIT),
        isPreviewTruncated: capture.rawHtml.length > RAW_PREVIEW_CHAR_LIMIT,
      },
    })
  }

  async raw({ params, response }: HttpContext) {
    const capture = await PageCapture.findOrFail(params.id)
    response.header('Content-Type', 'text/html; charset=utf-8')
    response.header('Content-Disposition', `attachment; filename="capture-${capture.id}.html"`)
    response.header('Content-Security-Policy', "default-src 'none'; sandbox")
    return response.send(capture.rawHtml)
  }

  async destroy({ params, session, response }: HttpContext) {
    const capture = await PageCapture.findOrFail(params.id)
    await capture.delete()
    session.flash('success', 'Captura eliminada.')
    return response.redirect().toRoute('captures.index')
  }
}
