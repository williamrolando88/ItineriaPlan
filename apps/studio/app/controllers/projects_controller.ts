import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import Project from '#models/project'
import { createProjectValidator, updateProjectValidator } from '#validators/lodging'
import { serializeProjectHeader } from '#services/proposal_summary'

function flashValidationError(ctx: HttpContext, field: string, message: string) {
  ctx.session.flash('inputErrorsBag', { [field]: [message] })
  ctx.session.flash('error', message)
  return ctx.response.redirect().back()
}

export default class ProjectsController {
  async index({ request, inertia }: HttpContext) {
    const showArchived = request.qs().archived === '1' || request.qs().archived === 'true'

    const query = Project.query()
      .preload('travelers')
      .preload('proposals')
      .orderBy('createdAt', 'desc')

    if (!showArchived) {
      query.where('status', 'active')
    }

    const [projects, archivedRows] = await Promise.all([
      query,
      Project.query().where('status', 'archived').count('* as total'),
    ])
    const archivedCount = Number(archivedRows[0]?.$extras.total ?? 0)

    return inertia.render('projects/index', {
      projects: projects.map((project) => ({
        ...serializeProjectHeader(project),
        proposalsCount: project.proposals.length,
        createdAt: project.createdAt.toISO()!,
      })),
      showArchived,
      archivedCount,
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
      status: payload.status ?? 'active',
      startDate,
      endDate,
    })

    ctx.session.flash('success', 'Proyecto creado.')
    return ctx.response.redirect().toRoute('projects.show', { id: project.id })
  }

  async show({ params, inertia }: HttpContext) {
    const project = await Project.query()
      .where('id', params.id)
      .preload('travelers', (q) => q.orderBy('createdAt', 'asc'))
      .preload('proposals', (q) => q.orderBy('createdAt', 'desc').preload('stages'))
      .firstOrFail()

    return inertia.render('projects/show', {
      project: serializeProjectHeader(project),
      proposals: project.proposals.map((p, idx) => ({
        id: p.id,
        version: project.proposals.length - idx,
        roomsCount: p.roomsCount,
        notes: p.notes ?? [],
        createdAt: p.createdAt.toISO()!,
        stagesCount: p.stages.length,
        isActive: p.id === project.activeProposalId,
      })),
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
      status: payload.status ?? project.status,
      startDate,
      endDate,
    })
    await project.save()

    ctx.session.flash('success', 'Proyecto actualizado.')
    return ctx.response.redirect().back()
  }

  async toggleArchive({ params, session, response }: HttpContext) {
    const project = await Project.findOrFail(params.id)
    const archiving = project.status !== 'archived'
    project.status = archiving ? 'archived' : 'active'
    await project.save()

    session.flash('success', archiving ? 'Proyecto archivado.' : 'Proyecto reactivado.')
    return response.redirect().back()
  }

  async destroy({ params, session, response }: HttpContext) {
    const project = await Project.findOrFail(params.id)
    await project.delete()
    session.flash('success', 'Proyecto eliminado.')
    return response.redirect().toRoute('projects.index')
  }
}
