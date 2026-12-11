import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import Capture from '#models/capture'
import CaptureRawPage from '#models/capture_raw_page'
import ExtractedLodging from '#models/extracted_lodging'
import ExtractedLodgingPriceItem from '#models/extracted_lodging_price_item'
import { parseLodgingCapture } from '#services/parsers/index'

const PARSABLE_PROVIDERS = new Set(['AIRBNB', 'EXPEDIA_TAAP', 'AZABACHE'])

export function canAutoProcess(capture: Pick<Capture, 'captureType' | 'provider'>): boolean {
  return capture.captureType === 'LODGING' && PARSABLE_PROVIDERS.has(capture.provider)
}

export async function processCapture(captureId: string): Promise<Capture> {
  const capture = await Capture.query()
    .where('id', captureId)
    .preload('rawPages', (q) => q.orderBy('position', 'asc'))
    .firstOrFail()

  if (capture.status === 'processed') {
    return capture
  }

  try {
    if (capture.captureType !== 'LODGING') {
      throw new Error(`No existe extractor para el tipo de captura ${capture.captureType}.`)
    }

    const parsed = parseLodgingCapture(
      capture.provider,
      capture.rawPages.map((p) => ({
        position: p.position,
        sourceUrl: p.sourceUrl,
        pageTitle: p.pageTitle,
        rawHtml: p.rawHtml,
      }))
    )

    if (!parsed.name && parsed.priceItems.length === 0) {
      throw new Error('El parser no pudo extraer nombre ni precios del HTML capturado.')
    }

    await db.transaction(async (trx) => {
      await ExtractedLodging.query({ client: trx }).where('capture_id', capture.id).delete()

      const lodging = await ExtractedLodging.create(
        {
          captureId: capture.id,
          provider: parsed.provider,
          name: parsed.name,
          sourceUrl: parsed.sourceUrl,
          nights: parsed.nights,
          roomsCount: parsed.roomsCount,
          adultsCount: parsed.adultsCount,
          childrenCount: parsed.childrenCount,
          rating: parsed.rating,
          taxesIncluded: parsed.taxesIncluded,
          refundable: parsed.refundable,
          cancellationSummary: parsed.cancellationSummary,
          breakfastIncluded: parsed.breakfastIncluded,
          roomSummary: parsed.roomSummary,
          images: parsed.images,
        },
        { client: trx }
      )

      if (parsed.priceItems.length > 0) {
        await ExtractedLodgingPriceItem.createMany(
          parsed.priceItems.map((item, index) => ({
            extractedLodgingId: lodging.id,
            displayOrder: index + 1,
            kind: item.kind,
            amount: item.amount,
            currency: item.currency,
            label: item.label,
            dueDate: item.dueDate ? DateTime.fromISO(item.dueDate) : null,
          })),
          { client: trx }
        )
      }

      capture.useTransaction(trx)
      capture.status = 'processed'
      capture.processedAt = DateTime.utc()
      capture.errorMessage = null
      await capture.save()

      // Purge staging HTML once structured data is safely persisted
      await CaptureRawPage.query({ client: trx }).where('capture_id', capture.id).delete()
    })

    return capture
  } catch (error) {
    capture.status = 'failed'
    capture.errorMessage = error instanceof Error ? error.message : 'Error al procesar la captura.'
    await capture.save()
    return capture
  }
}
