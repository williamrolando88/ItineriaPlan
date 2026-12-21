export type MediaType = 'image' | 'video'

export interface ElementBox {
  x: number
  y: number
  w: number
  h: number
  anchor?: 'top-left' | 'center' | 'bottom-left'
}

export interface SocialElement {
  id: string
  type: 'text' | 'badge' | 'image' | 'logo' | 'gradient'
  box: ElementBox
  props: Record<string, unknown>
}

export interface SocialScene {
  id: string
  durationSec: number
  background: {
    type: 'media' | 'color'
    mediaId?: string
    imageUrl?: string
    objectPosition?: string
    color?: string
  }
  elements: SocialElement[]
}

export interface SceneJson {
  schemaVersion: 1
  templateSlug: string
  mediaType: MediaType
  aspectRatio: string
  fps: number
  scenes: SocialScene[]
}

export interface CanvasDimensions {
  width: number
  height: number
}

export function getCanvasDimensions(aspectRatio: string): CanvasDimensions {
  switch (aspectRatio) {
    case '1:1':
      return { width: 1080, height: 1080 }
    case '9:16':
      return { width: 1080, height: 1920 }
    case '4:5':
    default:
      return { width: 1080, height: 1350 }
  }
}

export function getTotalDurationInFrames(sceneJson: SceneJson): number {
  const fps = Math.max(1, sceneJson.fps || 30)
  if (sceneJson.mediaType === 'image') {
    return 1
  }
  const total = sceneJson.scenes.reduce((acc, scene) => {
    const frames = Math.max(1, Math.round((scene.durationSec || 3) * fps))
    return acc + frames
  }, 0)
  return Math.max(1, total)
}

const INTERNAL_IMMICH_RE =
  /^\/api\/internal\/immich\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/(original|thumbnail)$/i

const PRIVATE_HOST_RE =
  /^(localhost|0\.|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$)/i

/**
 * Allows only internal Immich proxy paths or public HTTPS URLs (blocks SSRF/file://).
 */
export function isAllowedSocialImageUrl(url: string): boolean {
  if (INTERNAL_IMMICH_RE.test(url)) {
    return true
  }
  try {
    const parsed = new URL(url)
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.includes('.') &&
      !PRIVATE_HOST_RE.test(parsed.hostname)
    )
  } catch {
    return false
  }
}

/**
 * Verifies every imageUrl referenced inside a SceneJson passes isAllowedSocialImageUrl.
 */
export function hasOnlyAllowedImageUrls(sceneJson: { scenes?: unknown }): boolean {
  if (!Array.isArray(sceneJson.scenes)) return true
  for (const scene of sceneJson.scenes) {
    if (!scene || typeof scene !== 'object') continue
    const bg = (scene as { background?: { imageUrl?: unknown } }).background
    if (typeof bg?.imageUrl === 'string' && bg.imageUrl.length > 0) {
      if (!isAllowedSocialImageUrl(bg.imageUrl)) return false
    }
    const elements = (scene as { elements?: unknown }).elements
    if (!Array.isArray(elements)) continue
    for (const el of elements) {
      if (!el || typeof el !== 'object') continue
      const props = (el as { props?: { imageUrl?: unknown } }).props
      if (typeof props?.imageUrl === 'string' && props.imageUrl.length > 0) {
        if (!isAllowedSocialImageUrl(props.imageUrl)) return false
      }
    }
  }
  return true
}

/**
 * Rewrites internal Immich proxy paths to the browser-authenticated preview route.
 */
export function resolveBrowserImageUrl(url: string): string {
  const match = INTERNAL_IMMICH_RE.exec(url)
  if (match) {
    return `/social/immich/${match[1]}/preview`
  }
  return url
}

/**
 * Rewrites internal Immich proxy paths to the renderer's local authenticated proxy.
 */
export function resolveRendererImageUrl(url: string, rendererLocalOrigin: string): string {
  const match = INTERNAL_IMMICH_RE.exec(url)
  if (match) {
    return `${rendererLocalOrigin}/_proxy/immich/${match[1]}/${match[2]}`
  }
  return url
}
