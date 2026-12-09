import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { DateTime } from 'luxon'
import Project from '#models/project'
import Traveler from '#models/traveler'
import Proposal from '#models/proposal'
import Stage from '#models/stage'
import LodgingOption from '#models/lodging_option'

test.group('Projects and lodging proposals schema', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('persists full hierarchy with UUIDs, jsonb arrays, numeric fields, and active proposal link', async ({
    assert,
  }) => {
    const project = await Project.create({
      name: 'Europa 2027',
      status: 'active',
      startDate: DateTime.fromISO('2027-06-01'),
      endDate: DateTime.fromISO('2027-06-15'),
    })

    const traveler = await Traveler.create({
      projectId: project.id,
      firstName: 'Ana',
      paternalSurname: 'Perez',
      birthDate: DateTime.fromISO('1990-04-10'),
      documentType: 'passport',
      documentNumber: 'P123456',
    })

    const proposal = await Proposal.create({
      projectId: project.id,
      roomsCount: 2,
      notes: ['Check-in desde las 15:00', 'Desayuno incluido en Madrid'],
    })

    project.activeProposalId = proposal.id
    await project.save()

    const stage1 = await Stage.create({
      proposalId: proposal.id,
      city: 'Madrid',
      checkIn: DateTime.fromISO('2027-06-01'),
      checkOut: DateTime.fromISO('2027-06-05'),
    })

    // Adjacent checkout/checkin on same day (2027-06-05) must succeed
    const stage2 = await Stage.create({
      proposalId: proposal.id,
      city: 'Roma',
      checkIn: DateTime.fromISO('2027-06-05'),
      checkOut: DateTime.fromISO('2027-06-10'),
    })

    const option = await LodgingOption.create({
      stageId: stage1.id,
      platform: 'BOOKING',
      name: 'Hotel Sol',
      locationReference: 'Puerta del Sol',
      rating: 9.2,
      description: 'Hotel céntrico',
      sourceUrl: 'https://www.booking.com/hotel/es/sol.html',
      images: ['https://cdn.example.com/1.webp', 'https://cdn.example.com/2.webp'],
      refundable: 'yes',
      breakfastIncluded: true,
      totalAmount: 1250.5,
      totalCurrency: 'USD',
      taxesIncluded: true,
      localTaxAmount: 18.75,
      localTaxCurrency: 'EUR',
    })

    const reloadedOption = await LodgingOption.findOrFail(option.id)
    const reloadedProposal = await Proposal.findOrFail(proposal.id)
    const reloadedProject = await Project.findOrFail(project.id)

    assert.isString(traveler.id)
    assert.equal(stage2.city, 'Roma')
    assert.deepEqual(reloadedProposal.notes, [
      'Check-in desde las 15:00',
      'Desayuno incluido en Madrid',
    ])
    assert.deepEqual(reloadedOption.images, [
      'https://cdn.example.com/1.webp',
      'https://cdn.example.com/2.webp',
    ])
    assert.strictEqual(reloadedOption.rating, 9.2)
    assert.strictEqual(reloadedOption.totalAmount, 1250.5)
    assert.strictEqual(reloadedOption.localTaxAmount, 18.75)
    assert.equal(reloadedProject.activeProposalId, proposal.id)

    // Deleting active proposal sets active_proposal_id to null
    await proposal.delete()
    await reloadedProject.refresh()
    assert.isNull(reloadedProject.activeProposalId)
  })

  test('enforces non-overlapping stages, non-blank unique documents, and valid date ranges', async ({
    assert,
  }) => {
    await assert.rejects(async () => {
      await Project.create({
        name: 'Invalid Status',
        status: 'draft' as 'active',
        startDate: DateTime.fromISO('2027-06-01'),
        endDate: DateTime.fromISO('2027-06-05'),
      })
    }, /projects_status_check/)

    await assert.rejects(async () => {
      await Project.create({
        name: 'Invalid Dates',
        status: 'active',
        startDate: DateTime.fromISO('2027-06-10'),
        endDate: DateTime.fromISO('2027-06-05'),
      })
    }, /projects_dates_check/)

    const project = await Project.create({
      name: 'Constraint Test',
      status: 'active',
      startDate: DateTime.fromISO('2027-06-01'),
      endDate: DateTime.fromISO('2027-06-15'),
    })

    await Traveler.create({
      projectId: project.id,
      firstName: 'Luis',
      paternalSurname: 'Gomez',
      birthDate: DateTime.fromISO('1988-01-01'),
      documentType: 'id_card',
      documentNumber: 'ABC-123',
    })

    await assert.rejects(async () => {
      await Traveler.create({
        projectId: project.id,
        firstName: 'Otro',
        paternalSurname: 'Gomez',
        birthDate: DateTime.fromISO('1991-01-01'),
        documentType: 'id_card',
        documentNumber: 'ABC-123',
      })
    }, /travelers_project_id_document_type_document_number_unique/)

    await assert.rejects(async () => {
      await Traveler.create({
        projectId: project.id,
        firstName: 'Blanco',
        paternalSurname: 'Gomez',
        birthDate: DateTime.fromISO('1991-01-01'),
        documentType: 'passport',
        documentNumber: '   ',
      })
    }, /travelers_document_number_not_blank/)

    const proposal = await Proposal.create({
      projectId: project.id,
      roomsCount: 1,
    })

    await Stage.create({
      proposalId: proposal.id,
      city: 'Madrid',
      checkIn: DateTime.fromISO('2027-06-01'),
      checkOut: DateTime.fromISO('2027-06-05'),
    })

    await assert.rejects(async () => {
      await Stage.create({
        proposalId: proposal.id,
        city: 'Barcelona',
        checkIn: DateTime.fromISO('2027-06-03'),
        checkOut: DateTime.fromISO('2027-06-07'),
      })
    }, /stages_no_overlap/)
  })
})
