import { DateTime } from 'luxon'
import { test } from '@japa/runner'
import server from '@adonisjs/core/services/server'
import testUtils from '@adonisjs/core/services/test_utils'
import env from '#start/env'
import User from '#models/user'
import Capture from '#models/capture'
import CaptureRawPage from '#models/capture_raw_page'
import ExtractedLodging from '#models/extracted_lodging'
import ExtractedLodgingPriceItem from '#models/extracted_lodging_price_item'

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

async function createCaptureWithPages(input: {
  sourceUrl: string
  provider: Capture['provider']
  pageTitle: string
  status?: Capture['status']
  captureType?: Capture['captureType']
  capturedAt?: DateTime
  pages: Array<{ url: string; title?: string; html: string }>
}) {
  const capturedAt = input.capturedAt ?? DateTime.utc()

  const capture = await Capture.create({
    captureType: input.captureType ?? 'LODGING',
    sourceUrl: input.sourceUrl,
    provider: input.provider,
    pageTitle: input.pageTitle,
    status: input.status ?? 'captured',
    capturedAt,
  })

  await CaptureRawPage.createMany(
    input.pages.map((p, index) => ({
      captureId: capture.id,
      position: index + 1,
      sourceUrl: p.url,
      pageTitle: p.title ?? input.pageTitle,
      rawHtml: p.html,
      htmlBytes: Buffer.byteLength(p.html, 'utf8'),
      capturedAt,
    }))
  )

  return capture
}

test.group('Extension captures API and Studio /captures routes', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('auto-processes supported provider captures, persists extracted lodging, and purges raw HTML', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    const apiKey = env.get('EXTENSION_API_KEY').release()

    // 1. Ping auth checks
    const pingNoAuth = await fetch(`${baseUrl}/api/extension/ping`)
    assert.equal(pingNoAuth.status, 401)
    assert.deepEqual(await pingNoAuth.json(), { error: 'Unauthorized' })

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

    // 3. Invalid payload returns 422 JSON
    const invalidRes = await fetch(`${baseUrl}/api/extension/captures`, {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ pages: [{ url: 'ftp://bad.example.com', html: '' }] }),
    })
    assert.equal(invalidRes.status, 422)

    // 4. Supported provider (AIRBNB) auto-processes and purges raw pages
    const page1Html = `<html><head>
      <meta property="og:title" content="Condo · Ambato · ★4.95 · 3 habitaciones · 4 camas · 2 baños">
    </head><body><h1>Penthouse La Catedral</h1></body></html>`
    const page2Html = `<html><body>
      <p>Valoración 4.95 de 5; 106 reseñas</p>
      <p>Si cancelas antes del check-in recibirás un reembolso parcial.</p>
      <h2>Información del precio</h2>
      <div>2 noches x $51.18 USD</div><div>$102.36 USD</div>
      <div>Total</div><div>USD</div><div>$102.36 USD</div>
    </body></html>`

    const createRes = await fetch(`${baseUrl}/api/extension/captures`, {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${apiKey}`,
        'content-type': 'application/json',
        'accept': 'application/json',
      },
      body: JSON.stringify({
        captureType: 'LODGING',
        pages: [
          {
            url: 'https://www.airbnb.com.ec/rooms/621916523077850537?check_in=2026-12-11&check_out=2026-12-13',
            pageTitle: 'Penthouse La Catedral - Airbnb',
            html: page1Html,
            capturedAt: '2026-12-08T18:00:00.000Z',
          },
          {
            url: 'https://www.airbnb.com.ec/book/stays/621916523077850537?numberOfAdults=2&numberOfChildren=0&checkin=2026-12-11&checkout=2026-12-13&guestCurrency=USD',
            pageTitle: 'Solicita reservar · Airbnb',
            html: page2Html,
            capturedAt: '2026-12-08T18:01:00.000Z',
          },
        ],
      }),
    })
    assert.equal(createRes.status, 201)
    const created = (await createRes.json()) as {
      id: string
      captureType: string
      provider: string
      status: string
      pagesCount: number
    }
    assert.equal(created.captureType, 'LODGING')
    assert.equal(created.provider, 'AIRBNB')
    assert.equal(created.status, 'processed')
    assert.equal(created.pagesCount, 2)

    // Raw pages are purged after transition to processed
    const remainingRaw = await CaptureRawPage.query().where('capture_id', created.id)
    assert.lengthOf(remainingRaw, 0)

    // Extracted lodging + price items persisted
    const lodging = await ExtractedLodging.query()
      .where('capture_id', created.id)
      .preload('priceItems', (q) => q.orderBy('display_order', 'asc'))
      .firstOrFail()
    assert.equal(lodging.name, 'Penthouse La Catedral')
    assert.equal(lodging.rating, 9.9)
    assert.equal(lodging.nights, 2)
    assert.equal(lodging.adultsCount, 2)
    assert.equal(lodging.refundable, 'PARTIAL')
    assert.lengthOf(lodging.priceItems, 1)
    assert.equal(lodging.priceItems[0].amount, 102.36)
    assert.equal(lodging.priceItems[0].currency, 'USD')
  })

  test('renders /captures, downloads raw HTML for unprocessed capture, processes on demand, and cascades delete', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    await User.create({
      fullName: 'Operadora',
      email: 'ops@itineriaplan.test',
      password: 'secret-password-123',
    })

    const html1 = `<html><head><meta property="og:title" content="Apartamento · Madrid · ★4.50 · 2 habitaciones"></head><body><h1>Casa Bonita</h1></body></html>`
    const html2 = `<html><body><h2>Información del precio</h2><div>2 noches x $150.00 USD</div><div>$300.00 USD</div></body></html>`
    const capture = await createCaptureWithPages({
      sourceUrl: 'https://www.airbnb.com/rooms/42?check_in=2027-01-10&check_out=2027-01-12',
      provider: 'AIRBNB',
      pageTitle: 'Casa Bonita',
      pages: [
        {
          url: 'https://www.airbnb.com/rooms/42?check_in=2027-01-10&check_out=2027-01-12',
          title: 'Casa Bonita',
          html: html1,
        },
        {
          url: 'https://www.airbnb.com/book/stays/42?checkin=2027-01-10&checkout=2027-01-12&numberOfAdults=2',
          title: 'Confirmar y pagar',
          html: html2,
        },
      ],
    })

    const req = createSessionRequester(baseUrl)
    await req('GET', '/login')
    const loginRes = await req('POST', '/login', {
      email: 'ops@itineriaplan.test',
      password: 'secret-password-123',
    })
    assert.equal(loginRes.status, 302)

    const listRes = await req('GET', '/captures')
    assert.equal(listRes.status, 200)
    assert.include(await listRes.text(), 'Casa Bonita')

    const raw2Res = await req('GET', `/captures/${capture.id}/raw?page=2`)
    assert.equal(raw2Res.status, 200)
    assert.equal(await raw2Res.text(), html2)

    // Process manually via POST /captures/:id/process -> extracts & purges raw HTML
    const processRes = await req('POST', `/captures/${capture.id}/process`)
    assert.equal(processRes.status, 302)

    const reloaded = await Capture.findOrFail(capture.id)
    assert.equal(reloaded.status, 'processed')
    assert.lengthOf(await CaptureRawPage.query().where('capture_id', capture.id), 0)

    const lodging = await ExtractedLodging.findByOrFail('capture_id', capture.id)
    assert.equal(lodging.name, 'Casa Bonita')
    assert.equal(lodging.rating, 9)

    const showRes = await req('GET', `/captures/${capture.id}`)
    assert.equal(showRes.status, 200)

    const badIdRes = await req('GET', '/captures/not-a-uuid')
    assert.equal(badIdRes.status, 404)

    // Deleting capture cascades to extracted_lodgings and extracted_lodging_price_items
    const deleteRes = await req('DELETE', `/captures/${capture.id}`)
    assert.equal(deleteRes.status, 302)
    assert.isNull(await Capture.find(capture.id))
    assert.isNull(await ExtractedLodging.find(lodging.id))
    assert.lengthOf(
      await ExtractedLodgingPriceItem.query().where('extracted_lodging_id', lodging.id),
      0
    )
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
      await createCaptureWithPages({
        sourceUrl: `https://www.expediataap.com/hotel/item-${i}.html`,
        provider: 'EXPEDIA_TAAP',
        pageTitle: `Hotel Madrid ${i}`,
        status: i === 21 ? 'processed' : 'captured',
        capturedAt: baseTime.plus({ minutes: i }),
        pages: [
          {
            url: `https://www.expediataap.com/hotel/item-${i}.html`,
            html: '<html><body><main>Hotel</main></body></html>',
          },
        ],
      })
    }

    await createCaptureWithPages({
      sourceUrl: 'https://www.airbnb.com/rooms/kioto-loft-99',
      provider: 'AIRBNB',
      pageTitle: 'Loft con terraza',
      status: 'captured',
      capturedAt: baseTime.plus({ minutes: 30 }),
      pages: [
        {
          url: 'https://www.airbnb.com/rooms/kioto-loft-99',
          html: '<html><body><main>Loft</main></body></html>',
        },
      ],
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
          data: Array<{
            pageTitle: string | null
            provider: string
            status: string
            captureType: string
            rawPagesCount: number
          }>
          meta: { total: number; perPage: number; currentPage: number; lastPage: number }
        }
        filters: { q: string; provider: string; status: string }
      }
    }

    const initRes = await req('GET', '/captures')
    const initHtml = await initRes.text()
    const versionMatch = initHtml.match(/<script[^>]*data-page="app"[^>]*>([\s\S]*?)<\/script>/)
    assert.isNotNull(versionMatch)
    const initialPage = JSON.parse(versionMatch![1]) as { version: string }

    const fetchInertia = async (path: string) => {
      const res = await req('GET', path, undefined, {
        'x-inertia': 'true',
        'x-inertia-version': initialPage.version,
      })
      assert.equal(res.status, 200)
      return (await res.json()) as CapturesInertiaPayload
    }

    const page1 = await fetchInertia('/captures')
    assert.equal(page1.props.captures.meta.total, 22)
    assert.lengthOf(page1.props.captures.data, 20)
    assert.equal(page1.props.captures.data[0].captureType, 'LODGING')
    assert.equal(page1.props.captures.data[0].rawPagesCount, 1)

    const outOfRangePage = await fetchInertia('/captures?page=99')
    assert.equal(outOfRangePage.props.captures.meta.currentPage, 2)
    assert.lengthOf(outOfRangePage.props.captures.data, 2)

    const byUrl = await fetchInertia('/captures?q=KIOTO-LOFT')
    assert.equal(byUrl.props.captures.meta.total, 1)
    assert.equal(byUrl.props.captures.data[0].pageTitle, 'Loft con terraza')

    const filtered = await fetchInertia('/captures?provider=EXPEDIA_TAAP&status=processed')
    assert.equal(filtered.props.captures.meta.total, 1)
    assert.equal(filtered.props.captures.data[0].pageTitle, 'Hotel Madrid 21')
  })
})
