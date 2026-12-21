import http from 'node:http'
import path from 'node:path'
import fs from 'node:fs/promises'
import { timingSafeEqual } from 'node:crypto'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream as WebReadableStream } from 'node:stream/web'
import { fileURLToPath } from 'node:url'
import { bundle } from '@remotion/bundler'
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer'
import { hasOnlyAllowedImageUrls, type SceneJson } from '@itineriaplan/social-templates'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT ?? 4000)
const SOCIAL_MEDIA_DIR = process.env.SOCIAL_MEDIA_DIR ?? '/data/social-media'
const STUDIO_INTERNAL_URL = (process.env.STUDIO_INTERNAL_URL ?? 'http://studio:3333').replace(
  /\/+$/,
  ''
)
const SOCIAL_API_KEY = process.env.SOCIAL_API_KEY ?? ''
const MAX_QUEUE_DEPTH = 4
const MAX_BODY_BYTES = 1_000_000

const UUID_PNG_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$/i
const UUID_MP4_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.mp4$/i
const PROXY_PATH_RE =
  /^\/_proxy\/immich\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/(original|thumbnail)$/i

let cachedBundleUrl: string | null = null
let activeRender = false
const pendingQueue: Array<() => void> = []

async function getServeUrl(): Promise<string> {
  if (cachedBundleUrl) return cachedBundleUrl
  const prebuiltDir = path.resolve(__dirname, '../remotion-bundle')
  try {
    await fs.access(path.join(prebuiltDir, 'index.html'))
    cachedBundleUrl = prebuiltDir
    return cachedBundleUrl
  } catch {
    const entryPoint = path.resolve(__dirname, 'remotion/index.ts')
    cachedBundleUrl = await bundle({ entryPoint })
    return cachedBundleUrl
  }
}

async function acquireSlot(): Promise<boolean> {
  if (!activeRender) {
    activeRender = true
    return true
  }
  if (pendingQueue.length >= MAX_QUEUE_DEPTH) {
    return false
  }
  await new Promise<void>((resolve) => pendingQueue.push(resolve))
  activeRender = true
  return true
}

function releaseSlot(): void {
  const next = pendingQueue.shift()
  if (next) {
    next()
  } else {
    activeRender = false
  }
}

function sendJson(res: http.ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

async function readJsonBody(req: http.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let total = 0
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    total += buf.length
    if (total > MAX_BODY_BYTES) {
      throw new Error('PAYLOAD_TOO_LARGE')
    }
    chunks.push(buf)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function isLoopback(remoteAddress: string | undefined): boolean {
  return (
    remoteAddress === '127.0.0.1' ||
    remoteAddress === '::1' ||
    remoteAddress === '::ffff:127.0.0.1'
  )
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

function isAuthorized(req: http.IncomingMessage, res: http.ServerResponse): boolean {
  if (!SOCIAL_API_KEY) {
    sendJson(res, 503, { error: 'SOCIAL_API_KEY is not configured' })
    return false
  }
  const authHeader = req.headers.authorization ?? ''
  if (!authHeader.startsWith('Bearer ')) {
    sendJson(res, 401, { error: 'Unauthorized' })
    return false
  }
  const token = authHeader.slice('Bearer '.length).trim()
  if (!safeEqual(token, SOCIAL_API_KEY)) {
    sendJson(res, 401, { error: 'Unauthorized' })
    return false
  }
  return true
}

async function handleImmichProxy(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  assetId: string,
  variant: string
): Promise<void> {
  if (!isLoopback(req.socket.remoteAddress)) {
    sendJson(res, 403, { error: 'Forbidden' })
    return
  }
  const headers: Record<string, string> = {}
  if (SOCIAL_API_KEY) {
    headers.authorization = `Bearer ${SOCIAL_API_KEY}`
  }
  try {
    const upstream = await fetch(
      `${STUDIO_INTERNAL_URL}/api/internal/immich/${assetId}/${variant}`,
      { headers, signal: AbortSignal.timeout(15_000) }
    )
    if (!upstream.ok || !upstream.body) {
      sendJson(res, upstream.ok ? 502 : upstream.status, { error: 'Upstream Immich proxy failed' })
      return
    }
    res.writeHead(200, {
      'content-type': upstream.headers.get('content-type') ?? 'application/octet-stream',
    })
    await pipeline(Readable.fromWeb(upstream.body as WebReadableStream), res)
  } catch (err) {
    console.error('[renderer] immich proxy failed:', err)
    if (!res.headersSent) {
      sendJson(res, 502, { error: 'Upstream Immich proxy error' })
    } else if (!res.destroyed) {
      res.destroy()
    }
  }
}

async function handleRenderRequest(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  mode: 'still' | 'video'
): Promise<void> {
  if (!isAuthorized(req, res)) {
    return
  }

  let body: { outputFilename?: unknown; sceneJson?: unknown }
  try {
    body = (await readJsonBody(req)) as { outputFilename?: unknown; sceneJson?: unknown }
  } catch (err) {
    const status = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400
    sendJson(res, status, { error: 'Invalid JSON payload' })
    return
  }

  const outputFilename = typeof body.outputFilename === 'string' ? body.outputFilename : ''
  const filenameRe = mode === 'still' ? UUID_PNG_RE : UUID_MP4_RE
  if (!filenameRe.test(outputFilename)) {
    sendJson(res, 422, { error: `Invalid outputFilename for /${mode === 'still' ? 'still' : 'render'}` })
    return
  }

  const sceneJson = body.sceneJson as SceneJson | undefined
  if (
    !sceneJson ||
    sceneJson.schemaVersion !== 1 ||
    !Array.isArray(sceneJson.scenes) ||
    sceneJson.scenes.length === 0
  ) {
    sendJson(res, 422, { error: 'Invalid sceneJson (expected schemaVersion: 1 with scenes)' })
    return
  }

  if (!hasOnlyAllowedImageUrls(sceneJson)) {
    sendJson(res, 422, { error: 'sceneJson contains disallowed imageUrl' })
    return
  }

  const acquired = await acquireSlot()
  if (!acquired) {
    sendJson(res, 429, { error: 'Renderer busy, queue full' })
    return
  }

  const startedAt = Date.now()
  const finalPath = path.join(SOCIAL_MEDIA_DIR, outputFilename)
  const tmpPath = path.join(SOCIAL_MEDIA_DIR, `.tmp-${outputFilename}`)

  try {
    await fs.mkdir(SOCIAL_MEDIA_DIR, { recursive: true })
    const serveUrl = await getServeUrl()
    const inputProps = {
      sceneJson,
      rendererLocalOrigin: `http://127.0.0.1:${PORT}`,
    }

    const composition = await selectComposition({
      serveUrl,
      id: 'SocialPost',
      inputProps,
    })

    if (mode === 'still') {
      await renderStill({
        composition,
        serveUrl,
        output: tmpPath,
        inputProps,
        frame: 0,
        imageFormat: 'png',
      })
    } else {
      await renderMedia({
        composition,
        serveUrl,
        codec: 'h264',
        outputLocation: tmpPath,
        inputProps,
        concurrency: 1,
      })
    }

    await fs.rename(tmpPath, finalPath)
    const stat = await fs.stat(finalPath)

    sendJson(res, 200, {
      outputFilename,
      bytes: stat.size,
      durationMs: Date.now() - startedAt,
    })
  } catch (err) {
    await fs.rm(tmpPath, { force: true }).catch(() => {})
    console.error('[renderer] render failed:', err)
    sendJson(res, 500, { error: 'Render failed' })
  } finally {
    releaseSlot()
  }
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url ?? '/').split('?')[0]

  if (req.method === 'GET' && urlPath === '/health') {
    sendJson(res, 200, { ok: true, busy: activeRender, queued: pendingQueue.length })
    return
  }

  if (req.method === 'GET') {
    const match = PROXY_PATH_RE.exec(urlPath)
    if (match) {
      void handleImmichProxy(req, res, match[1], match[2])
      return
    }
  }

  if (req.method === 'POST' && urlPath === '/still') {
    void handleRenderRequest(req, res, 'still')
    return
  }

  if (req.method === 'POST' && urlPath === '/render') {
    void handleRenderRequest(req, res, 'video')
    return
  }

  sendJson(res, 404, { error: 'Not found' })
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[renderer] listening on http://0.0.0.0:${PORT} (dir: ${SOCIAL_MEDIA_DIR})`)
})
