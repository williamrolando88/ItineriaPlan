export type MediaType = 'image' | 'video'

export const ALLOWED_ASPECT_RATIOS = ['4:5', '1:1', '9:16'] as const
export type AspectRatio = (typeof ALLOWED_ASPECT_RATIOS)[number]

/**
 * Closed palette mapped from @itineriaplan/brand (packages/brand/tokens.css).
 * SceneJson v2 specs may only reference these token keys (no arbitrary hex colors).
 */
export const BRAND_COLOR_TOKENS = {
  'surface-light': '#f4f1de',
  'surface-elevated': '#eae6cf',
  'surface-muted': '#d7d4c3',
  'surface-dark': '#121714',
  'surface-dark-elevated': '#161d19',
  'brand-card': '#fbf9ee',
  'brand-card-dark': '#19201c',
  'ink-dark': '#2c2f33',
  'ink-secondary': '#43474c',
  'ink-muted': '#656a70',
  'brand-primary': '#306349',
  'brand-primary-hover': '#3c7357',
  'brand-accent': '#58816e',
  'brand-star': '#d97706',
  'brand-border': '#e5e1cc',
  'brand-border-dark': '#242e28',
  transparent: 'transparent',
} as const

export type BrandColorToken = keyof typeof BRAND_COLOR_TOKENS

export const ALLOWED_ELEMENT_TYPES = [
  'text',
  'badge',
  'image',
  'logo',
  'gradient',
  'card',
  'shape',
  'divider',
  'list',
] as const
export type SocialElementType = (typeof ALLOWED_ELEMENT_TYPES)[number]

export const ANIMATION_PRESETS = ['none', 'fade-in', 'slide-up', 'ken-burns', 'scale-in'] as const
export type AnimationPreset = (typeof ANIMATION_PRESETS)[number]

export const SCENE_TRANSITIONS = ['cut', 'fade'] as const
export type SceneTransition = (typeof SCENE_TRANSITIONS)[number]

export interface ElementBox {
  x: number
  y: number
  w: number
  h: number
  anchor?: 'top-left' | 'center' | 'bottom-left'
}

export interface ElementAnimation {
  preset: AnimationPreset
  enterFrame?: number
  durationFrames?: number
}

export interface ElementStyle {
  zIndex?: number
  padding?: number
  borderRadius?: number
  opacity?: number
}

export interface SocialElement {
  id: string
  type: SocialElementType
  box: ElementBox
  props: Record<string, unknown>
  animation?: ElementAnimation
  style?: ElementStyle
}

export interface SocialScene {
  id: string
  durationSec: number
  transition?: SceneTransition
  background: {
    type: 'media' | 'color'
    mediaId?: string
    imageUrl?: string
    objectPosition?: string
    color?: string
    colorToken?: BrandColorToken
    animation?: AnimationPreset
  }
  elements: SocialElement[]
}

export interface SceneJson {
  schemaVersion: 1 | 2
  templateSlug?: string
  mediaType: MediaType
  aspectRatio: string
  fps: number
  scenes: SocialScene[]
}

export interface CanvasDimensions {
  width: number
  height: number
}

export function isBrandColorToken(value: unknown): value is BrandColorToken {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(BRAND_COLOR_TOKENS, value)
}

export function resolveBrandColor(
  value: unknown,
  fallback: BrandColorToken,
  allowLegacyRaw = false
): string {
  if (isBrandColorToken(value)) {
    return BRAND_COLOR_TOKENS[value]
  }
  if (allowLegacyRaw && typeof value === 'string' && value.trim().length > 0) {
    return value
  }
  return BRAND_COLOR_TOKENS[fallback]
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
