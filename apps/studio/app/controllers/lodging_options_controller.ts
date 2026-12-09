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

    const flashImagesError = (message: string) => {
      session.flash('inputErrorsBag', { imagesText: [message] })
      session.flash('error', message)
      return response.redirect().back()
    }

    if (images.length === 0) {
      return flashImagesError('Agrega al menos 1 URL de imagen.')
    }

    if (images.length > 4) {
      return flashImagesError('Puedes agregar como máximo 4 URLs de imagen.')
    }

    const hasInvalidUrl = images.some((line) => {
      try {
        const parsed = new URL(line)
        return parsed.protocol !== 'http:' && parsed.protocol !== 'https:'
      } catch {
        return true
      }
    })

    if (hasInvalidUrl) {
      return flashImagesError('Cada imagen debe ser una URL válida con http:// o https://.')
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
      taxesIncluded: payload.taxesIncluded ?? false,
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
