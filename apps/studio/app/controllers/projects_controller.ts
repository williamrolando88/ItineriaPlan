import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import Project from '#models/project'
import { createProjectValidator, updateProjectValidator } from '#validators/lodging'
import { serializeProjectHeader, serializeProposal } from '#services/proposal_summary'
import {
  DOCUMENT_TYPES,
  PLATFORM_TYPES,
  PROJECT_STATUSES,
  REFUNDABLE_POLICIES,
} from '#types/lodging'

function flashValidationError(ctx: HttpContext, field: string, message: string) {
  ctx.session.flash('inputErrorsBag', { [field]: [message] })
  ctx.session.flash('error', message)
  return ctx.response.redirect().back()
}

export default class ProjectsController {
  async index({ inertia }: HttpContext) {
    const projects = await Project.query()
      .preload('travelers')
      .preload('proposals')
      .orderBy('createdAt', 'desc')

    return inertia.render('projects/index', {
      projects: projects.map((project) => ({
        ...serializeProjectHeader(project),
        proposalsCount: project.proposals.length,
        createdAt: project.createdAt.toISO()!,
      })),
    })
  }

  async store(ctx: HttpContext) {
    const payload = await ctx.request.validateUsing(createProjectValidator)
    const startDate = DateTime.fromISO(payload.startDate)
    const endDate = DateTime.fromISO(payload.endDate)

    if (endDate <= startDate) {
      return flashValidationError(
        ctx,
        'endDate',
        'La fecha de fin debe ser posterior a la fecha de inicio.'
      )
    }

    const project = await Project.create({
      name: payload.name,
      status: payload.status ?? 'draft',
      startDate,
      endDate,
    })

    ctx.session.flash('success', 'Proyecto creado.')
    return ctx.response.redirect().toRoute('projects.show', { id: project.id })
  }

  async show({ params, request, inertia }: HttpContext) {
    const project = await Project.query()
      .where('id', params.id)
      .preload('travelers', (q) => q.orderBy('createdAt', 'asc'))
      .preload('proposals', (q) =>
        q
          .orderBy('createdAt', 'desc')
          .preload('stages', (sq) =>
            sq
              .orderBy('checkIn', 'asc')
              .preload('lodgingOptions', (oq) => oq.orderBy('createdAt', 'asc'))
          )
      )
      .firstOrFail()

    const requestedProposalId = request.qs().proposal as string | undefined
    const selectedProposal =
      project.proposals.find((p) => p.id === requestedProposalId) ??
      project.proposals.find((p) => p.id === project.activeProposalId) ??
      project.proposals[0] ??
      null

    return inertia.render('projects/show', {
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
      proposals: project.proposals.map((p, idx) => ({
        id: p.id,
        version: project.proposals.length - idx,
        roomsCount: p.roomsCount,
        createdAt: p.createdAt.toISO()!,
        stagesCount: p.stages.length,
        isActive: p.id === project.activeProposalId,
      })),
      selectedProposal: selectedProposal ? serializeProposal(selectedProposal) : null,
      catalogs: {
        projectStatuses: [...PROJECT_STATUSES],
        documentTypes: [...DOCUMENT_TYPES],
        platformTypes: [...PLATFORM_TYPES],
        refundablePolicies: [...REFUNDABLE_POLICIES],
      },
    })
  }

  async update(ctx: HttpContext) {
    const project = await Project.findOrFail(ctx.params.id)
    const payload = await ctx.request.validateUsing(updateProjectValidator)
    const startDate = DateTime.fromISO(payload.startDate)
    const endDate = DateTime.fromISO(payload.endDate)

    if (endDate <= startDate) {
      return flashValidationError(
        ctx,
        'endDate',
        'La fecha de fin debe ser posterior a la fecha de inicio.'
      )
    }

    project.merge({
      name: payload.name,
      status: payload.status,
      startDate,
      endDate,
    })
    await project.save()

    ctx.session.flash('success', 'Proyecto actualizado.')
    return ctx.response.redirect().back()
  }

  async destroy({ params, session, response }: HttpContext) {
    const project = await Project.findOrFail(params.id)
    await project.delete()
    session.flash('success', 'Proyecto eliminado.')
    return response.redirect().toRoute('projects.index')
  }
}
