import { test } from '@japa/runner'
import server from '@adonisjs/core/services/server'
import testUtils from '@adonisjs/core/services/test_utils'
import User from '#models/user'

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

  test('blocks public signup, redirects /, and requires auth for Studio routes', async ({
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

    // Root redirects to /captures
    const rootRes = await client.request('GET', '/')
    assert.equal(rootRes.status, 302)
    assert.equal(rootRes.headers.get('location'), '/captures')

    // Unauthenticated /captures redirects to /login
    const unauthCaptures = await client.request('GET', '/captures')
    assert.equal(unauthCaptures.status, 302)
    assert.equal(unauthCaptures.headers.get('location'), '/login')

    // Establish CSRF cookie and log in
    const loginPage = await client.request('GET', '/login')
    assert.equal(loginPage.status, 200)

    const loginRes = await client.request('POST', '/login', {
      email: 'ops@itineriaplan.test',
      password: 'secret-password-123',
    })
    assert.equal(loginRes.status, 302)
    assert.equal(loginRes.headers.get('location'), '/dashboard')

    // Removed project routes return 404
    const removedProjectRes = await client.request('GET', '/projects')
    assert.equal(removedProjectRes.status, 404)
  })
})
