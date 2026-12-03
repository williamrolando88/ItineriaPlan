import type { HttpContext } from '@adonisjs/core/http'
import Stage from '#models/stage'
import LodgingOption from '#models/lodging_option'
import { createLodgingOptionValidator } from '#validators/lodging'

export default class LodgingOptionsController {
  async store({ params, request, session, response }: HttpContext) {
    const stage = await Stage.findOrFail(params.stageId)
    const payload = await request.validateUsing(createLodgingOptionValidator)

    const images = payload.imagesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 4)

    if (images.length === 0) {
      const message = 'Agrega al menos 1 URL de imagen.'
      session.flash('inputErrorsBag', { imagesText: [message] })
      session.flash('error', message)
      return response.redirect().back()
    }

    await LodgingOption.create({
      stageId: stage.id,
      platform: payload.platform,
      name: payload.name,
      locationReference: payload.locationReference || null,
      rating: payload.rating ?? null,
      description: payload.description,
      sourceUrl: payload.sourceUrl,
      images,
      refundable: payload.refundable,
      breakfastIncluded: payload.breakfastIncluded ?? false,
      totalAmount: payload.totalAmount,
      totalCurrency: payload.totalCurrency,
      taxesIncluded: payload.taxesIncluded ?? true,
      localTaxAmount: payload.localTaxAmount ?? null,
      localTaxCurrency: payload.localTaxCurrency || null,
    })

    session.flash('success', 'Opción de alojamiento agregada.')
    return response.redirect().back()
  }

  async destroy({ params, session, response }: HttpContext) {
    const option = await LodgingOption.query()
      .where('id', params.id)
      .where('stageId', params.stageId)
      .firstOrFail()

    await option.delete()
    session.flash('success', 'Opción eliminada.')
    return response.redirect().back()
  }
}
