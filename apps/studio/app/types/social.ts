export const EMBEDDING_DIMENSIONS = 1536

export const MEDIA_SOURCES = ['immich', 'pexels', 'pixabay', 'wikimedia', 'unsplash', 'ai'] as const
export type MediaSource = (typeof MEDIA_SOURCES)[number]

export const MEDIA_TYPES = ['image', 'video'] as const
export type MediaType = (typeof MEDIA_TYPES)[number]

export const SOCIAL_PLATFORMS = ['ig', 'fb'] as const
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number]

export const PUBLICATION_STATUSES = ['draft', 'ready', 'published'] as const
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number]

export const RENDERED_FILENAME_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|mp4)$/i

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

export function formatPgVector(values: number[]): string {
  if (values.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(`Expected ${EMBEDDING_DIMENSIONS} embedding dimensions, got ${values.length}`)
  }
  for (const v of values) {
    if (!Number.isFinite(v)) {
      throw new Error('Embedding vector contains non-finite value')
    }
  }
  return `[${values.join(',')}]`
}
