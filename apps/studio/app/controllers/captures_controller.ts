import type { HttpContext } from '@adonisjs/core/http'
import Capture, { CAPTURE_STATUSES } from '#models/capture'
import CaptureRawPage from '#models/capture_raw_page'
import { processCapture } from '#services/capture_processor'
import { PLATFORM_TYPES } from '#types/lodging'

const RAW_PREVIEW_CHAR_LIMIT = 120_000
const CAPTURES_PER_PAGE = 20

function escapeLikePattern(value: string): string {
  return value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_')
}

export default class CapturesController {
  async index({ request, inertia }: HttpContext) {
    const qs = request.qs()
    const q = typeof qs.q === 'string' ? qs.q.trim() : ''
    const rawProvider = typeof qs.provider === 'string' ? qs.provider.trim() : ''
    const rawStatus = typeof qs.status === 'string' ? qs.status.trim() : ''
    const parsedPage = Number.parseInt(String(qs.page ?? '1'), 10)
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1

    const provider = (PLATFORM_TYPES as readonly string[]).includes(rawProvider)
      ? rawProvider
      : 'ALL'
    const status = (CAPTURE_STATUSES as readonly string[]).includes(rawStatus) ? rawStatus : 'ALL'

    const buildQuery = () => {
      const query = Capture.query()
        .select(
          'id',
          'captureType',
          'sourceUrl',
          'provider',
          'pageTitle',
          'status',
          'capturedAt',
          'processedAt',
          'createdAt'
        )
        .withCount('rawPages')
        .orderBy('createdAt', 'desc')

      if (q) {
        const pattern = `%${escapeLikePattern(q)}%`
        query.where((sub) => {
          sub.whereILike('page_title', pattern).orWhereILike('source_url', pattern)
        })
      }

      if (provider !== 'ALL') {
        query.where('provider', provider)
      }

      if (status !== 'ALL') {
        query.where('status', status)
      }

      return query
    }

    let paginator = await buildQuery().paginate(page, CAPTURES_PER_PAGE)
    if (paginator.lastPage >= 1 && page > paginator.lastPage) {
      paginator = await buildQuery().paginate(paginator.lastPage, CAPTURES_PER_PAGE)
    }

    return inertia.render('captures/index', {
      captures: {
        data: paginator.all().map((capture) => ({
          id: capture.id,
          captureType: capture.captureType,
          sourceUrl: capture.sourceUrl,
          provider: capture.provider,
          pageTitle: capture.pageTitle,
          rawPagesCount: Number(capture.$extras.rawPages_count ?? 0),
          status: capture.status,
          capturedAt: capture.capturedAt.toISO()!,
          processedAt: capture.processedAt?.toISO() ?? null,
          createdAt: capture.createdAt.toISO()!,
        })),
        meta: {
          total: paginator.total,
          perPage: paginator.perPage,
          currentPage: paginator.currentPage,
          lastPage: paginator.lastPage,
        },
      },
      filters: {
        q,
        provider,
        status,
      },
    })
  }

  async show({ params, inertia }: HttpContext) {
    const capture = await Capture.query()
      .where('id', params.id)
      .preload('rawPages', (query) => query.orderBy('position', 'asc'))
      .preload('extractedLodging', (query) => {
        query.preload('priceItems', (itemsQuery) => itemsQuery.orderBy('display_order', 'asc'))
      })
      .firstOrFail()

    const lodging = capture.extractedLodging

    return inertia.render('captures/show', {
      capture: {
        id: capture.id,
        captureType: capture.captureType,
        sourceUrl: capture.sourceUrl,
        provider: capture.provider,
        pageTitle: capture.pageTitle,
        status: capture.status,
        errorMessage: capture.errorMessage,
        capturedAt: capture.capturedAt.toISO()!,
        processedAt: capture.processedAt?.toISO() ?? null,
        createdAt: capture.createdAt.toISO()!,
        pages: capture.rawPages.map((page) => ({
          id: page.id,
          position: page.position,
          sourceUrl: page.sourceUrl,
          pageTitle: page.pageTitle,
          htmlBytes: page.htmlBytes,
          capturedAt: page.capturedAt.toISO()!,
          rawHtmlPreview: page.rawHtml.slice(0, RAW_PREVIEW_CHAR_LIMIT),
          isPreviewTruncated: page.rawHtml.length > RAW_PREVIEW_CHAR_LIMIT,
        })),
        extractedLodging: lodging
          ? {
              id: lodging.id,
              provider: lodging.provider,
              name: lodging.name,
              sourceUrl: lodging.sourceUrl,
              nights: lodging.nights,
              roomsCount: lodging.roomsCount,
              adultsCount: lodging.adultsCount,
              childrenCount: lodging.childrenCount,
              rating: lodging.rating,
              taxesIncluded: lodging.taxesIncluded,
              refundable: lodging.refundable,
              cancellationSummary: lodging.cancellationSummary,
              breakfastIncluded: lodging.breakfastIncluded,
              roomSummary: lodging.roomSummary,
              images: lodging.images,
              priceItems: lodging.priceItems.map((item) => ({
                id: item.id,
                displayOrder: item.displayOrder,
                kind: item.kind,
                amount: item.amount,
                currency: item.currency,
                label: item.label,
                dueDate: item.dueDate?.toISODate() ?? null,
              })),
            }
          : null,
      },
    })
  }

  async process({ params, session, response }: HttpContext) {
    const updated = await processCapture(params.id)
    if (updated.status === 'processed') {
      session.flash('success', 'Captura procesada y HTML temporal eliminado.')
    } else {
      session.flash('error', updated.errorMessage ?? 'No se pudo procesar la captura.')
    }
    return response.redirect().toRoute('captures.show', { id: updated.id })
  }

  async raw({ params, request, response }: HttpContext) {
    const capture = await Capture.findOrFail(params.id)
    const rawPos = Number.parseInt(String(request.qs().page ?? '1'), 10)
    const position = Number.isFinite(rawPos) && rawPos >= 1 ? rawPos : 1

    const page = await CaptureRawPage.query()
      .where('capture_id', capture.id)
      .where('position', position)
      .firstOrFail()

    const filename =
      position > 1 ? `capture-${capture.id}-p${position}.html` : `capture-${capture.id}.html`

    response.header('Content-Type', 'text/html; charset=utf-8')
    response.header('Content-Disposition', `attachment; filename="${filename}"`)
    response.header('Content-Security-Policy', "default-src 'none'; sandbox")
    return response.send(page.rawHtml)
  }

  async destroy({ params, session, response }: HttpContext) {
    const capture = await Capture.findOrFail(params.id)
    await capture.delete()
    session.flash('success', 'Captura eliminada.')
    return response.redirect().toRoute('captures.index')
  }
}
