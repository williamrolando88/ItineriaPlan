import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import Proposal from '#models/proposal'
import Stage from '#models/stage'
import { createStageValidator } from '#validators/lodging'

export default class StagesController {
  async store({ params, request, session, response }: HttpContext) {
    const proposal = await Proposal.findOrFail(params.proposalId)
    const payload = await request.validateUsing(createStageValidator)
    const checkIn = DateTime.fromISO(payload.checkIn)
    const checkOut = DateTime.fromISO(payload.checkOut)

    if (checkOut <= checkIn) {
      const message = 'La fecha de salida debe ser posterior a la de entrada.'
      session.flash('inputErrorsBag', { checkOut: [message] })
      session.flash('error', message)
      return response.redirect().back()
    }

    try {
      await Stage.create({
        proposalId: proposal.id,
        city: payload.city,
        checkIn,
        checkOut,
      })
    } catch (error) {
      const code = (error as { code?: string }).code
      if (code === '23P01' || code === '23505') {
        const message = 'Las fechas se solapan con otra etapa existente en esta propuesta.'
        session.flash('inputErrorsBag', { checkIn: [message] })
        session.flash('error', message)
        return response.redirect().back()
      }
      throw error
    }

    session.flash('success', 'Etapa agregada.')
    return response.redirect().back()
  }

  async destroy({ params, session, response }: HttpContext) {
    const stage = await Stage.query()
      .where('id', params.id)
      .where('proposalId', params.proposalId)
      .firstOrFail()

    await stage.delete()
    session.flash('success', 'Etapa eliminada.')
    return response.redirect().back()
  }
}
