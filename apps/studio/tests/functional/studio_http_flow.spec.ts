import { test } from '@japa/runner'
import server from '@adonisjs/core/services/server'
import testUtils from '@adonisjs/core/services/test_utils'
import User from '#models/user'
import Project from '#models/project'
import Proposal from '#models/proposal'
import Stage from '#models/stage'
import LodgingOption from '#models/lodging_option'

class HttpSessionClient {
  #cookies = new Map<string, string>()
  #baseUrl: string

  constructor(baseUrl: string) {
    this.#baseUrl = baseUrl
  }

  async request(method: string, path: string, body?: Record<string, unknown>, referer?: string) {
    const headers: Record<string, string> = {}
    if (this.#cookies.size > 0) {
      headers.cookie = [...this.#cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ')
    }

    const xsrf = this.#cookies.get('XSRF-TOKEN')
    if (xsrf && method !== 'GET' && method !== 'HEAD') {
      headers['x-xsrf-token'] = decodeURIComponent(xsrf)
    }

    if (referer) {
      headers.referer = `${this.#baseUrl}${referer}`
    }

    let payload: string | undefined
    if (body !== undefined) {
      headers['content-type'] = 'application/json'
      payload = JSON.stringify(body)
    }

    const res = await fetch(`${this.#baseUrl}${path}`, {
      method,
      headers,
      body: payload,
      redirect: 'manual',
    })

    for (const raw of res.headers.getSetCookie()) {
      const [pair] = raw.split(';')
      const eqIdx = pair.indexOf('=')
      if (eqIdx > 0) {
        this.#cookies.set(pair.slice(0, eqIdx).trim(), pair.slice(eqIdx + 1).trim())
      }
    }

    return res
  }
}

function getBaseUrl() {
  const addr = server.getNodeServer()?.address()
  if (!addr || typeof addr === 'string') {
    throw new Error('HTTP test server is not listening on a TCP port')
  }
  const host =
    addr.address === '::' || addr.address === '0.0.0.0'
      ? '127.0.0.1'
      : addr.address.includes(':')
        ? `[${addr.address}]`
        : addr.address
  return `http://${host}:${addr.port}`
}

test.group('Studio HTTP flow and validations', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('blocks public signup, redirects /, returns 404 on non-UUID params, and enforces full proposal flow', async ({
    assert,
  }) => {
    await User.create({
      fullName: 'Operador Interno',
      email: 'ops@itineriaplan.test',
      password: 'secret-password-123',
    })

    const client = new HttpSessionClient(getBaseUrl())

    // Public healthcheck returns 200 without auth
    const healthRes = await client.request('GET', '/health')
    assert.equal(healthRes.status, 200)
    assert.deepEqual(await healthRes.json(), { status: 'ok' })

    // Public signup is disabled
    const signupGet = await client.request('GET', '/signup')
    assert.equal(signupGet.status, 404)
    const signupPost = await client.request('POST', '/signup', {
      fullName: 'Attacker',
      email: 'attacker@example.com',
      password: 'password123',
      passwordConfirmation: 'password123',
    })
    assert.equal(signupPost.status, 404)

    // Root redirects to /projects (which sends unauthenticated users to /login)
    const rootRes = await client.request('GET', '/')
    assert.equal(rootRes.status, 302)
    assert.equal(rootRes.headers.get('location'), '/projects')

    // Establish CSRF cookie and log in
    const loginPage = await client.request('GET', '/login')
    assert.equal(loginPage.status, 200)

    const loginRes = await client.request('POST', '/login', {
      email: 'ops@itineriaplan.test',
      password: 'secret-password-123',
    })
    assert.equal(loginRes.status, 302)
    assert.equal(loginRes.headers.get('location'), '/dashboard')

    // Non-UUID parameters return 404 instead of 500
    const badProjectRes = await client.request('GET', '/projects/cualquier-cosa')
    assert.equal(badProjectRes.status, 404)

    // Invalid calendar date (2027-02-31) is rejected by validator
    const badDateRes = await client.request(
      'POST',
      '/projects',
      {
        name: 'Fecha Invalida',
        startDate: '2027-02-31',
        endDate: '2027-03-05',
      },
      '/projects'
    )
    assert.equal(badDateRes.status, 302)
    assert.lengthOf(await Project.all(), 0)

    // Valid project creation
    const createProjectRes = await client.request(
      'POST',
      '/projects',
      {
        name: 'Japon 2027',
        startDate: '2027-06-01',
        endDate: '2027-06-15',
      },
      '/projects'
    )
    assert.equal(createProjectRes.status, 302)
    const project = await Project.firstOrFail()

    // Create proposal
    const createProposalRes = await client.request(
      'POST',
      `/projects/${project.id}/proposals`,
      { roomsCount: 1, notesText: 'Notas iniciales' },
      `/projects/${project.id}`
    )
    assert.equal(createProposalRes.status, 302)
    const proposal = await Proposal.firstOrFail()

    // Proposal show works for valid ID and returns 404 for unknown UUID
    const showProposalRes = await client.request(
      'GET',
      `/projects/${project.id}/proposals/${proposal.id}`
    )
    assert.equal(showProposalRes.status, 200)

    const missingProposalRes = await client.request(
      'GET',
      `/projects/${project.id}/proposals/00000000-0000-0000-0000-000000000000`
    )
    assert.equal(missingProposalRes.status, 404)

    // Create stage 1 and reject overlapping stage 2
    const stage1Res = await client.request(
      'POST',
      `/proposals/${proposal.id}/stages`,
      { city: 'Tokio', checkIn: '2027-06-01', checkOut: '2027-06-05' },
      `/projects/${project.id}/proposals/${proposal.id}`
    )
    assert.equal(stage1Res.status, 302)

    const overlapStageRes = await client.request(
      'POST',
      `/proposals/${proposal.id}/stages`,
      { city: 'Kioto', checkIn: '2027-06-03', checkOut: '2027-06-07' },
      `/projects/${project.id}/proposals/${proposal.id}`
    )
    assert.equal(overlapStageRes.status, 302)
    const stages = await Stage.query().where('proposalId', proposal.id)
    assert.lengthOf(stages, 1)

    const stage = stages[0]
    const proposalPath = `/projects/${project.id}/proposals/${proposal.id}`

    // Reject invalid image URL protocol
    await client.request(
      'POST',
      `/stages/${stage.id}/options`,
      {
        platform: 'BOOKING',
        name: 'Hotel Malo',
        description: 'URL invalida',
        sourceUrl: 'https://www.booking.com/hotel/jp/test.html',
        imagesText: 'ftp://cdn.example.com/1.jpg',
        refundable: 'yes',
        totalAmount: 500,
        totalCurrency: 'USD',
        taxesIncluded: false,
      },
      proposalPath
    )
    assert.lengthOf(await LodgingOption.all(), 0)

    // Reject more than 4 image URLs instead of silently slicing
    await client.request(
      'POST',
      `/stages/${stage.id}/options`,
      {
        platform: 'BOOKING',
        name: 'Hotel 5 Fotos',
        description: 'Demasiadas fotos',
        sourceUrl: 'https://www.booking.com/hotel/jp/test.html',
        imagesText: [
          'https://cdn.example.com/1.jpg',
          'https://cdn.example.com/2.jpg',
          'https://cdn.example.com/3.jpg',
          'https://cdn.example.com/4.jpg',
          'https://cdn.example.com/5.jpg',
        ].join('\n'),
        refundable: 'yes',
        totalAmount: 500,
        totalCurrency: 'USD',
        taxesIncluded: false,
      },
      proposalPath
    )
    assert.lengthOf(await LodgingOption.all(), 0)

    // Save lodging option with taxesIncluded: false (and omitted checkbox case)
    await client.request(
      'POST',
      `/stages/${stage.id}/options`,
      {
        platform: 'BOOKING',
        name: 'Hotel Sin Impuestos',
        description: 'Impuestos no incluidos',
        sourceUrl: 'https://www.booking.com/hotel/jp/test.html',
        imagesText: 'https://cdn.example.com/1.jpg\nhttps://cdn.example.com/2.jpg',
        refundable: 'no',
        totalAmount: 800,
        totalCurrency: 'USD',
        taxesIncluded: false,
      },
      proposalPath
    )

    await client.request(
      'POST',
      `/stages/${stage.id}/options`,
      {
        platform: 'AIRBNB',
        name: 'Depto Checkbox Desmarcado',
        description: 'Checkbox omitido equivale a false',
        sourceUrl: 'https://www.airbnb.com/rooms/12345',
        imagesText: 'https://cdn.example.com/3.jpg',
        refundable: 'partial',
        totalAmount: 650,
        totalCurrency: 'USD',
      },
      proposalPath
    )

    const options = await LodgingOption.query().orderBy('createdAt', 'asc')
    assert.lengthOf(options, 2)
    assert.isFalse(options[0].taxesIncluded)
    assert.isFalse(options[1].taxesIncluded)
  })
})
