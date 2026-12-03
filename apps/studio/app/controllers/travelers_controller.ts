import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import Project from '#models/project'
import Traveler from '#models/traveler'
import { createTravelerValidator } from '#validators/lodging'

export default class TravelersController {
  async store({ params, request, session, response }: HttpContext) {
    const project = await Project.findOrFail(params.projectId)
    const payload = await request.validateUsing(createTravelerValidator)
    const normalizedDocument = payload.documentNumber.trim().toUpperCase()

    try {
      await Traveler.create({
        projectId: project.id,
        firstName: payload.firstName,
        middleName: payload.middleName || null,
        paternalSurname: payload.paternalSurname,
        maternalSurname: payload.maternalSurname || null,
        birthDate: DateTime.fromISO(payload.birthDate),
        documentType: payload.documentType,
        documentNumber: normalizedDocument,
      })
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        const message = 'Ya existe un viajero con ese tipo y número de documento en este proyecto.'
        session.flash('inputErrorsBag', { documentNumber: [message] })
        session.flash('error', message)
        return response.redirect().back()
      }
      throw error
    }

    session.flash('success', 'Viajero agregado.')
    return response.redirect().back()
  }

  async destroy({ params, session, response }: HttpContext) {
    const traveler = await Traveler.query()
      .where('id', params.id)
      .where('projectId', params.projectId)
      .firstOrFail()

    await traveler.delete()
    session.flash('success', 'Viajero eliminado.')
    return response.redirect().back()
  }
}
