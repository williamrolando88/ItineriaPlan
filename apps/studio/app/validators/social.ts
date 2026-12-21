import vine from '@vinejs/vine'
import {
  EMBEDDING_DIMENSIONS,
  MEDIA_SOURCES,
  MEDIA_TYPES,
  PUBLICATION_STATUSES,
  RENDERED_FILENAME_REGEX,
  SOCIAL_PLATFORMS,
} from '#types/social'

export const upsertMediaValidator = vine.create(
  vine.object({
    immichAssetId: vine.string().uuid().optional().nullable(),
    source: vine.enum(MEDIA_SOURCES),
    tags: vine.array(vine.string().trim().minLength(1).maxLength(100)).maxLength(50),
    story: vine.string().trim().minLength(1).maxLength(4000),
    embedding: vine.array(vine.number()).fixedLength(EMBEDDING_DIMENSIONS),
    aspectRatio: vine.string().trim().minLength(1).maxLength(16),
    location: vine.string().trim().maxLength(255).optional().nullable(),
    takenAt: vine.string().optional().nullable(),
    attribution: vine.string().trim().maxLength(1000).optional().nullable(),
  })
)

export const searchMediaValidator = vine.create(
  vine.object({
    embedding: vine.array(vine.number()).fixedLength(EMBEDDING_DIMENSIONS),
    aspectRatio: vine.string().trim().maxLength(16).optional(),
    source: vine.enum(MEDIA_SOURCES).optional(),
    excludeUsedDays: vine.number().min(0).max(3650).optional(),
    limit: vine.number().min(1).max(50).optional(),
  })
)

export const syncDiffMediaValidator = vine.create(
  vine.object({
    activeImmichAssetIds: vine.array(vine.string().uuid()).maxLength(10_000),
    pruneOrphans: vine.boolean().optional(),
  })
)

export const createPostValidator = vine.create(
  vine.object({
    templateSlug: vine.string().trim().maxLength(100).optional(),
    mediaIds: vine.array(vine.string().uuid()).maxLength(20).optional(),
    mediaType: vine.enum(MEDIA_TYPES).optional(),
    platform: vine.enum(SOCIAL_PLATFORMS),
    caption: vine.string().maxLength(5000).optional(),
    content: vine.record(vine.any()).optional(),
    sceneJson: vine.record(vine.any()).optional(),
    scheduledFor: vine.string().optional().nullable(),
    renderNow: vine.boolean().optional(),
  })
)

export const updatePostValidator = vine.create(
  vine.object({
    status: vine.enum(PUBLICATION_STATUSES).optional(),
    caption: vine.string().maxLength(5000).optional(),
    sceneJson: vine.record(vine.any()).optional(),
    renderedMediaPath: vine.string().regex(RENDERED_FILENAME_REGEX).optional().nullable(),
    externalPostId: vine.string().trim().maxLength(255).optional().nullable(),
    publishedAt: vine.string().optional().nullable(),
    scheduledFor: vine.string().optional().nullable(),
  })
)
