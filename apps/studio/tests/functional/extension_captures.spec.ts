import { DateTime } from 'luxon'
import { test } from '@japa/runner'
import server from '@adonisjs/core/services/server'
import testUtils from '@adonisjs/core/services/test_utils'
import env from '#start/env'
import User from '#models/user'
import PageCapture from '#models/page_capture'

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

function createSessionRequester(baseUrl: string) {
  const cookies = new Map<string, string>()
  return async (
    method: string,
    path: string,
    body?: Record<string, unknown>,
    extraHeaders?: Record<string, string>
  ) => {
    const headers: Record<string, string> = { ...extraHeaders }
    if (cookies.size > 0) {
      headers.cookie = [...cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ')
    }
    const xsrf = cookies.get('XSRF-TOKEN')
    if (xsrf && method !== 'GET' && method !== 'HEAD') {
      headers['x-xsrf-token'] = decodeURIComponent(xsrf)
    }
    if (body !== undefined) {
      headers['content-type'] = 'application/json'
    }
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      redirect: 'manual',
    })
    for (const raw of res.headers.getSetCookie()) {
      const [pair] = raw.split(';')
      const eq = pair.indexOf('=')
      if (eq > 0) cookies.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim())
    }
    return res
  }
}

test.group('Extension captures API and Studio /captures routes', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('enforces Bearer auth, JSON validation errors, CORS for chrome-extension://, and stores raw HTML', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    const apiKey = env.get('EXTENSION_API_KEY').release()

    // 1. Ping auth checks
    const pingNoAuth = await fetch(`${baseUrl}/api/extension/ping`)
    assert.equal(pingNoAuth.status, 401)
    assert.deepEqual(await pingNoAuth.json(), { error: 'Unauthorized' })

    const pingBadAuth = await fetch(`${baseUrl}/api/extension/ping`, {
      headers: { authorization: 'Bearer wrong-token' },
    })
    assert.equal(pingBadAuth.status, 401)

    const pingOk = await fetch(`${baseUrl}/api/extension/ping`, {
      headers: { authorization: `Bearer ${apiKey}` },
    })
    assert.equal(pingOk.status, 200)
    assert.deepEqual(await pingOk.json(), { ok: true })

    // 2. CORS preflight for chrome-extension:// origin on /api/extension/*
    const preflight = await fetch(`${baseUrl}/api/extension/captures`, {
      method: 'OPTIONS',
      headers: {
        'origin': 'chrome-extension://abcdefghijklmnop',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'authorization,content-type',
      },
    })
    assert.equal(preflight.status, 204)
    assert.equal(
      preflight.headers.get('access-control-allow-origin'),
      'chrome-extension://abcdefghijklmnop'
    )

    // 3. Invalid payload returns 422 JSON even without Accept: application/json
    const invalidRes = await fetch(`${baseUrl}/api/extension/captures`, {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ url: 'ftp://bad.example.com', html: '' }),
    })
    assert.equal(invalidRes.status, 422)
    const invalidJson = (await invalidRes.json()) as { errors?: unknown[] }
    assert.isArray(invalidJson.errors)

    // 4. Valid capture stores row in page_captures
    const sampleHtml = '<!doctype html><html><body><h1>Hotel Sol</h1></body></html>'
    const createRes = await fetch(`${baseUrl}/api/extension/captures`, {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${apiKey}`,
        'content-type': 'application/json',
        'accept': 'application/json',
      },
      body: JSON.stringify({
        url: 'https://www.booking.com/hotel/mx/hotel-sol.html',
        pageTitle: 'Hotel Sol - Cancun',
        html: sampleHtml,
        capturedAt: '2026-12-08T18:00:00.000Z',
      }),
    })
    assert.equal(createRes.status, 201)
    const created = (await createRes.json()) as {
      id: string
      provider: string
      status: string
      htmlBytes: number
    }
    assert.equal(created.provider, 'BOOKING')
    assert.equal(created.status, 'captured')
    assert.equal(created.htmlBytes, Buffer.byteLength(sampleHtml, 'utf8'))

    const row = await PageCapture.findOrFail(created.id)
    assert.equal(row.rawHtml, sampleHtml)
    assert.equal(row.pageTitle, 'Hotel Sol - Cancun')
  })

  test('renders /captures, downloads raw HTML, returns 404 on invalid UUID, and deletes capture', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    await User.create({
      fullName: 'Operadora',
      email: 'ops@itineriaplan.test',
      password: 'secret-password-123',
    })

    const capture = await PageCapture.create({
      sourceUrl: 'https://www.airbnb.com/rooms/42',
      provider: 'AIRBNB',
      pageTitle: 'Casa Bonita',
      rawHtml: '<html><body><main>Casa Bonita</main></body></html>',
      htmlBytes: 49,
      status: 'captured',
      capturedAt: DateTime.utc(),
    })

    // Log in via session cookie
    const req = createSessionRequester(baseUrl)

    await req('GET', '/login')
    const loginRes = await req('POST', '/login', {
      email: 'ops@itineriaplan.test',
      password: 'secret-password-123',
    })
    assert.equal(loginRes.status, 302)

    const listRes = await req('GET', '/captures')
    assert.equal(listRes.status, 200)
    const listHtml = await listRes.text()
    assert.include(listHtml, 'Casa Bonita')

    const showRes = await req('GET', `/captures/${capture.id}`)
    assert.equal(showRes.status, 200)

    const rawRes = await req('GET', `/captures/${capture.id}/raw`)
    assert.equal(rawRes.status, 200)
    assert.include(rawRes.headers.get('content-disposition') ?? '', `capture-${capture.id}.html`)
    assert.equal(await rawRes.text(), capture.rawHtml)

    const badIdRes = await req('GET', '/captures/not-a-uuid')
    assert.equal(badIdRes.status, 404)

    const deleteRes = await req('DELETE', `/captures/${capture.id}`)
    assert.equal(deleteRes.status, 302)
    assert.isNull(await PageCapture.find(capture.id))
  })

  test('supports server-side search, provider/status filters, and pagination on /captures', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    await User.create({
      fullName: 'Operadora',
      email: 'ops@itineriaplan.test',
      password: 'secret-password-123',
    })

    const baseTime = DateTime.utc(2026, 12, 1, 12, 0, 0)
    for (let i = 1; i <= 21; i++) {
      await PageCapture.create({
        sourceUrl: `https://www.booking.com/hotel/es/item-${i}.html`,
        provider: 'BOOKING',
        pageTitle: `Hotel Madrid ${i}`,
        rawHtml: '<html><body><main>Hotel</main></body></html>',
        htmlBytes: 44,
        status: i === 21 ? 'processed' : 'captured',
        capturedAt: baseTime.plus({ minutes: i }),
      })
    }

    await PageCapture.create({
      sourceUrl: 'https://www.airbnb.com/rooms/kioto-loft-99',
      provider: 'AIRBNB',
      pageTitle: 'Loft con terraza',
      rawHtml: '<html><body><main>Loft</main></body></html>',
      htmlBytes: 43,
      status: 'captured',
      capturedAt: baseTime.plus({ minutes: 30 }),
    })

    const req = createSessionRequester(baseUrl)

    await req('GET', '/login')
    await req('POST', '/login', {
      email: 'ops@itineriaplan.test',
      password: 'secret-password-123',
    })

    type CapturesInertiaPayload = {
      props: {
        captures: {
          data: Array<{ pageTitle: string | null; provider: string; status: string }>
          meta: { total: number; perPage: number; currentPage: number; lastPage: number }
        }
        filters: { q: string; provider: string; status: string }
      }
    }

    const initRes = await req('GET', '/captures')
    const initHtml = await initRes.text()
    const versionMatch = initHtml.match(/<script[^>]*data-page="app"[^>]*>([\s\S]*?)<\/script>/)
    assert.isNotNull(versionMatch)
    const initialPage = JSON.parse(versionMatch![1]) as {
      version: string
    }

    const fetchInertia = async (path: string) => {
      const res = await req('GET', path, undefined, {
        'x-inertia': 'true',
        'x-inertia-version': initialPage.version,
      })
      assert.equal(res.status, 200)
      return (await res.json()) as CapturesInertiaPayload
    }

    // Page 1 returns 20 items out of 22 total, page 2 returns remaining 2
    const page1 = await fetchInertia('/captures')
    assert.equal(page1.props.captures.meta.total, 22)
    assert.equal(page1.props.captures.meta.perPage, 20)
    assert.equal(page1.props.captures.meta.currentPage, 1)
    assert.equal(page1.props.captures.meta.lastPage, 2)
    assert.lengthOf(page1.props.captures.data, 20)

    const page2 = await fetchInertia('/captures?page=2')
    assert.equal(page2.props.captures.meta.currentPage, 2)
    assert.lengthOf(page2.props.captures.data, 2)

    // Out-of-range page clamps to lastPage instead of returning empty data
    const outOfRangePage = await fetchInertia('/captures?page=99')
    assert.equal(outOfRangePage.props.captures.meta.currentPage, 2)
    assert.equal(outOfRangePage.props.captures.meta.lastPage, 2)
    assert.lengthOf(outOfRangePage.props.captures.data, 2)

    // Search q matches page_title or source_url case-insensitively
    const byUrl = await fetchInertia('/captures?q=KIOTO-LOFT')
    assert.equal(byUrl.props.captures.meta.total, 1)
    assert.equal(byUrl.props.captures.data[0].pageTitle, 'Loft con terraza')

    // Provider + status filter
    const filtered = await fetchInertia('/captures?provider=BOOKING&status=processed')
    assert.equal(filtered.props.captures.meta.total, 1)
    assert.equal(filtered.props.captures.data[0].pageTitle, 'Hotel Madrid 21')
  })
})
