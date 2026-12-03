import type { HttpContext } from '@adonisjs/core/http'
import Project from '#models/project'
import Proposal from '#models/proposal'
import { createProposalValidator, updateProposalValidator } from '#validators/lodging'
import { serializeProjectHeader, serializeProposal } from '#services/proposal_summary'

function parseNotes(notesText?: string): string[] | null {
  if (!notesText) return null
  const lines = notesText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  return lines.length > 0 ? lines : null
}

export default class ProposalsController {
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
    return response
      .redirect()
      .toRoute('projects.show', { id: project.id }, { qs: { proposal: proposal.id } })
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

  async activate({ params, session, response }: HttpContext) {
    const project = await Project.findOrFail(params.projectId)
    const proposal = await Proposal.query()
      .where('id', params.id)
      .where('projectId', project.id)
      .firstOrFail()

    project.activeProposalId = proposal.id
    await project.save()

    session.flash('success', 'Propuesta marcada como activa.')
    return response
      .redirect()
      .toRoute('projects.show', { id: project.id }, { qs: { proposal: proposal.id } })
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
