import type { HttpContext } from '@adonisjs/core/http'
import Project from '#models/project'
import Proposal from '#models/proposal'
import { createProposalValidator, updateProposalValidator } from '#validators/lodging'
import { serializeProjectHeader, serializeProposal } from '#services/proposal_summary'
import { PLATFORM_TYPES, REFUNDABLE_POLICIES } from '#types/lodging'

function parseNotes(notesText?: string): string[] | null {
  if (!notesText) return null
  const lines = notesText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  return lines.length > 0 ? lines : null
}

async function loadProposalContext(projectId: string, proposalId: string) {
  const project = await Project.query()
    .where('id', projectId)
    .preload('travelers')
    .preload('proposals', (q) => q.orderBy('createdAt', 'desc'))
    .firstOrFail()

  const index = project.proposals.findIndex((p) => p.id === proposalId)
  if (index === -1) {
    throw new Error('Proposal not found for project')
  }

  const proposal = await Proposal.query()
    .where('id', proposalId)
    .where('projectId', project.id)
    .preload('stages', (sq) =>
      sq.orderBy('checkIn', 'asc').preload('lodgingOptions', (oq) => oq.orderBy('createdAt', 'asc'))
    )
    .firstOrFail()

  return {
    project,
    proposal,
    version: project.proposals.length - index,
  }
}

export default class ProposalsController {
  async show({ params, inertia, response }: HttpContext) {
    try {
      const { project, proposal, version } = await loadProposalContext(params.projectId, params.id)

      return inertia.render('projects/proposal_show', {
        project: serializeProjectHeader(project),
        proposal: {
          ...serializeProposal(proposal),
          version,
          isActive: proposal.id === project.activeProposalId,
        },
        catalogs: {
          platformTypes: [...PLATFORM_TYPES],
          refundablePolicies: [...REFUNDABLE_POLICIES],
        },
      })
    } catch {
      return response.notFound('Propuesta no encontrada')
    }
  }

  async store({ params, request, session, response }: HttpContext) {
    const project = await Project.findOrFail(params.projectId)
    const payload = await request.validateUsing(createProposalValidator)

    const proposal = await Proposal.create({
      projectId: project.id,
      roomsCount: payload.roomsCount,
      notes: parseNotes(payload.notesText),
    })

    if (!project.activeProposalId) {
      project.activeProposalId = proposal.id
      await project.save()
    }

    session.flash('success', 'Propuesta creada.')
    return response.redirect().toRoute('proposals.show', { projectId: project.id, id: proposal.id })
  }

  async update({ params, request, session, response }: HttpContext) {
    const proposal = await Proposal.query()
      .where('id', params.id)
      .where('projectId', params.projectId)
      .firstOrFail()
    const payload = await request.validateUsing(updateProposalValidator)

    proposal.roomsCount = payload.roomsCount
    proposal.notes = parseNotes(payload.notesText)
    await proposal.save()

    session.flash('success', 'Propuesta actualizada.')
    return response.redirect().back()
  }

  async destroy({ params, session, response }: HttpContext) {
    const proposal = await Proposal.query()
      .where('id', params.id)
      .where('projectId', params.projectId)
      .firstOrFail()

    await proposal.delete()
    session.flash('success', 'Propuesta eliminada.')
    return response.redirect().back()
  }

  async activate({ params, session, response }: HttpContext) {
    const project = await Project.findOrFail(params.projectId)
    const proposal = await Proposal.query()
      .where('id', params.id)
      .where('projectId', project.id)
      .firstOrFail()

    project.activeProposalId = proposal.id
    await project.save()

    session.flash('success', 'Propuesta marcada como activa.')
    return response.redirect().back()
  }

  async preview({ params, inertia }: HttpContext) {
    const project = await Project.query()
      .where('id', params.projectId)
      .preload('travelers')
      .firstOrFail()

    const proposal = await Proposal.query()
      .where('id', params.id)
      .where('projectId', project.id)
      .preload('stages', (sq) =>
        sq
          .orderBy('checkIn', 'asc')
          .preload('lodgingOptions', (oq) => oq.orderBy('createdAt', 'asc'))
      )
      .firstOrFail()

    return inertia.render('projects/preview', {
      project: serializeProjectHeader(project),
      proposal: serializeProposal(proposal),
    })
  }
}
