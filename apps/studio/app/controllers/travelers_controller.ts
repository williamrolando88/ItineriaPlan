import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import Project from '#models/project'
import Traveler from '#models/traveler'
import { travelerValidator } from '#validators/lodging'
import { serializeProjectHeader } from '#services/proposal_summary'
import { DOCUMENT_TYPE_LABELS, DOCUMENT_TYPES } from '#types/lodging'

async function saveTravelerPayload(
  ctx: HttpContext,
  apply: (fields: {
    firstName: string
    middleName: string | null
    paternalSurname: string
    maternalSurname: string | null
    birthDate: DateTime
    documentType: (typeof DOCUMENT_TYPES)[number]
    documentNumber: string
  }) => Promise<void>,
  successMessage: string
) {
  const payload = await ctx.request.validateUsing(travelerValidator)

  try {
    await apply({
      firstName: payload.firstName,
      middleName: payload.middleName || null,
      paternalSurname: payload.paternalSurname,
      maternalSurname: payload.maternalSurname || null,
      birthDate: DateTime.fromISO(payload.birthDate),
      documentType: payload.documentType,
      documentNumber: payload.documentNumber.trim().toUpperCase(),
    })
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      const message = 'Ya existe un viajero con ese tipo y número de documento en este proyecto.'
      ctx.session.flash('inputErrorsBag', { documentNumber: [message] })
      ctx.session.flash('error', message)
      return ctx.response.redirect().back()
    }
    throw error
  }

  ctx.session.flash('success', successMessage)
  return ctx.response.redirect().back()
}

export default class TravelersController {
  async index({ params, inertia }: HttpContext) {
    const project = await Project.query()
      .where('id', params.projectId)
      .preload('travelers', (q) => q.orderBy('createdAt', 'asc'))
      .firstOrFail()

    return inertia.render('projects/travelers', {
      project: serializeProjectHeader(project),
      travelers: project.travelers.map((t) => ({
        id: t.id,
        firstName: t.firstName,
        middleName: t.middleName,
        paternalSurname: t.paternalSurname,
        maternalSurname: t.maternalSurname,
        birthDate: t.birthDate.toISODate()!,
        documentType: t.documentType,
        documentNumber: t.documentNumber,
      })),
      documentTypes: DOCUMENT_TYPES.map((value) => ({
        value,
        label: DOCUMENT_TYPE_LABELS[value],
      })),
    })
  }

  async store(ctx: HttpContext) {
    const project = await Project.findOrFail(ctx.params.projectId)
    return saveTravelerPayload(
      ctx,
      async (fields) => {
        await Traveler.create({ projectId: project.id, ...fields })
      },
      'Viajero agregado.'
    )
  }

  async update(ctx: HttpContext) {
    const traveler = await Traveler.query()
      .where('id', ctx.params.id)
      .where('projectId', ctx.params.projectId)
      .firstOrFail()

    return saveTravelerPayload(
      ctx,
      async (fields) => {
        traveler.merge(fields)
        await traveler.save()
      },
      'Viajero actualizado.'
    )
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
