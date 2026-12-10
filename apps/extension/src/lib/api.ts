import type { CleanHtmlResult } from './clean_html'
import type { CaptureType } from './draft'
import { normalizeStudioUrl, type ExtensionSettings } from './settings'

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string }

export type CapturePayload = {
  captureType: CaptureType
  pages: CleanHtmlResult[]
}

export type CaptureResponse = {
  id: string
  captureType: CaptureType
  provider: string
  status: string
  htmlBytes: number
  pagesCount: number
  studioCaptureUrl: string
}

function mapHttpError(status: number, fallback: string): string {
  if (status === 401 || status === 403) return 'Clave API inválida.'
  if (status === 413) return 'La captura es demasiado grande para enviarse.'
  if (status === 422) return 'Datos inválidos al enviar la captura.'
  return `${fallback} (HTTP ${status}).`
}

async function requestStudio<T>(
  settings: ExtensionSettings,
  path: string,
  init: RequestInit,
  fallbackError: string
): Promise<ApiResult<T>> {
  const baseUrl = normalizeStudioUrl(settings.studioUrl)
  const apiKey = settings.apiKey.trim()
  if (!apiKey) {
    return { ok: false, error: 'Falta configurar la clave API.' }
  }

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
        ...init.headers,
      },
    })

    if (!res.ok) {
      return { ok: false, error: mapHttpError(res.status, fallbackError) }
    }

    const data = (await res.json()) as T
    return { ok: true, data }
  } catch {
    return { ok: false, error: 'No se pudo conectar con Studio.' }
  }
}

export async function testConnection(settings: ExtensionSettings): Promise<ApiResult<{ ok: true }>> {
  return requestStudio<{ ok: true }>(
    settings,
    '/api/extension/ping',
    { method: 'GET' },
    'Error al verificar conexión'
  )
}

export async function sendCapture(
  settings: ExtensionSettings,
  payload: CapturePayload
): Promise<ApiResult<CaptureResponse>> {
  const baseUrl = normalizeStudioUrl(settings.studioUrl)
  const result = await requestStudio<Omit<CaptureResponse, 'studioCaptureUrl'>>(
    settings,
    '/api/extension/captures',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'No se pudo guardar la captura'
  )

  if (!result.ok) {
    return result
  }

  return {
    ok: true,
    data: {
      ...result.data,
      studioCaptureUrl: `${baseUrl}/captures/${result.data.id}`,
    },
  }
}
