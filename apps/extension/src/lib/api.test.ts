import { afterEach, describe, expect, it } from 'bun:test'
import { sendCapture, testConnection } from './api'

const originalFetch = globalThis.fetch

function mockFetch(fn: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>) {
  globalThis.fetch = fn as unknown as typeof fetch
}

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('extension API client', () => {
  it('maps 401 and network errors to friendly Spanish messages', async () => {
    mockFetch(async () => new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 }))

    const authFail = await testConnection({
      studioUrl: 'https://studio.itineriaplan.com/',
      apiKey: 'bad-key',
    })
    expect(authFail).toEqual({ ok: false, error: 'Clave API inválida.' })

    mockFetch(async () => {
      throw new Error('ECONNREFUSED')
    })

    const netFail = await testConnection({
      studioUrl: 'https://studio.itineriaplan.com',
      apiKey: 'valid-key',
    })
    expect(netFail).toEqual({ ok: false, error: 'No se pudo conectar con Studio.' })
  })

  it('sends capture payload with Accept/Authorization headers and builds studioCaptureUrl', async () => {
    let seenUrl = ''
    let seenHeaders: Record<string, string> = {}

    mockFetch(async (input, init) => {
      seenUrl = String(input)
      seenHeaders = (init?.headers ?? {}) as Record<string, string>
      return new Response(
        JSON.stringify({
          id: 'cap-123',
          provider: 'BOOKING',
          status: 'captured',
          htmlBytes: 420,
        }),
        { status: 201 }
      )
    })

    const result = await sendCapture(
      { studioUrl: 'https://studio.itineriaplan.com///', apiKey: 'secret-key' },
      {
        url: 'https://www.booking.com/hotel/1',
        pageTitle: 'Hotel Test',
        html: '<html></html>',
        capturedAt: '2026-12-08T12:00:00.000Z',
      }
    )

    expect(seenUrl).toBe('https://studio.itineriaplan.com/api/extension/captures')
    expect(seenHeaders.Accept).toBe('application/json')
    expect(seenHeaders.Authorization).toBe('Bearer secret-key')
    expect(result).toEqual({
      ok: true,
      data: {
        id: 'cap-123',
        provider: 'BOOKING',
        status: 'captured',
        htmlBytes: 420,
        studioCaptureUrl: 'https://studio.itineriaplan.com/captures/cap-123',
      },
    })
  })
})
