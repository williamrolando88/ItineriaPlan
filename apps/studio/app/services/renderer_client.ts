import { randomUUID } from 'node:crypto'
import env from '#start/env'
import {
  RENDERED_FILENAME_REGEX,
  isDownloadableStatus,
  type MediaType,
  type PublicationStatus,
} from '#types/social'

export interface RenderResult {
  outputFilename: string
  bytes: number
  durationMs: number
}

export function buildRenderedUrl(
  filename: string | null,
  status: PublicationStatus
): string | null {
  if (!filename || !isDownloadableStatus(status)) return null
  const baseUrl = env.get('APP_URL').replace(/\/+$/, '')
  return `${baseUrl}/social-media/${filename}`
}

export async function renderPublicationAsset(input: {
  mediaType: MediaType
  sceneJson: Record<string, unknown>
}): Promise<RenderResult> {
  const rendererUrl = env.get('RENDERER_URL')?.replace(/\/+$/, '')
  if (!rendererUrl) {
    throw new Error('RENDERER_URL is not configured')
  }

  const isVideo = input.mediaType === 'video'
  const endpoint = isVideo ? '/render' : '/still'
  const outputFilename = `${randomUUID()}.${isVideo ? 'mp4' : 'png'}`

  const headers: Record<string, string> = { 'content-type': 'application/json' }
  const socialApiKey = env.get('SOCIAL_API_KEY')?.release()
  if (socialApiKey) {
    headers.authorization = `Bearer ${socialApiKey}`
  }

  const res = await fetch(`${rendererUrl}${endpoint}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      outputFilename,
      sceneJson: input.sceneJson,
    }),
    signal: AbortSignal.timeout(isVideo ? 180_000 : 45_000),
  })

  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`Renderer responded ${res.status}${detail ? `: ${detail}` : ''}`)
  }

  const data = (await res.json()) as Partial<RenderResult>
  if (!data.outputFilename || !RENDERED_FILENAME_REGEX.test(data.outputFilename)) {
    throw new Error('Renderer returned invalid outputFilename')
  }

  return {
    outputFilename: data.outputFilename,
    bytes: Number(data.bytes ?? 0),
    durationMs: Number(data.durationMs ?? 0),
  }
}
