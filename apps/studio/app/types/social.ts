export const EMBEDDING_DIMENSIONS = 1536

export const MEDIA_SOURCES = ['immich', 'pexels', 'pixabay', 'wikimedia', 'unsplash', 'ai'] as const
export type MediaSource = (typeof MEDIA_SOURCES)[number]

export const MEDIA_TYPES = ['image', 'video'] as const
export type MediaType = (typeof MEDIA_TYPES)[number]

export const SOCIAL_PLATFORMS = ['ig', 'fb'] as const
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number]

export const PUBLICATION_STATUS = {
  DRAFT: 'draft',
  READY: 'ready',
  PUBLISHED: 'published',
} as const

export const PUBLICATION_STATUSES = [
  PUBLICATION_STATUS.DRAFT,
  PUBLICATION_STATUS.READY,
  PUBLICATION_STATUS.PUBLISHED,
] as const
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number]

export const DOWNLOADABLE_PUBLICATION_STATUSES: readonly PublicationStatus[] = [
  PUBLICATION_STATUS.READY,
  PUBLICATION_STATUS.PUBLISHED,
]

export function isDownloadableStatus(status: PublicationStatus): boolean {
  return DOWNLOADABLE_PUBLICATION_STATUSES.includes(status)
}

export const RENDERED_FILENAME_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|mp4)$/i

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

export const TEMPLATE_CREATORS = ['human', 'agent'] as const
export type TemplateCreator = (typeof TEMPLATE_CREATORS)[number]

export const TEMPLATE_STATUS = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  ARCHIVED: 'archived',
} as const

export const TEMPLATE_STATUSES = [
  TEMPLATE_STATUS.DRAFT,
  TEMPLATE_STATUS.ACTIVE,
  TEMPLATE_STATUS.ARCHIVED,
] as const
export type TemplateStatus = (typeof TEMPLATE_STATUSES)[number]

export const TEMPLATE_SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,99}$/
