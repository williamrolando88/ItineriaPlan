import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { DateTime } from 'luxon'
import app from '@adonisjs/core/services/app'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import env from '#start/env'
import MediaCatalog from '#models/media_catalog'
import Publication from '#models/publication'
import SocialTemplate from '#models/social_template'
import { mergeContentIntoLayout, type ContentMergeInput } from '#services/scene_merger'
import { incrementUsageCounters } from '#services/social_usage'
import { resolveSceneMediaUrls, validateSceneJson } from '@itineriaplan/social-templates/validator'
import { buildRenderedUrl, renderPublicationAsset } from '#services/renderer_client'
import {
  DOWNLOADABLE_PUBLICATION_STATUSES,
  PUBLICATION_STATUS,
  PUBLICATION_STATUSES,
  RENDERED_FILENAME_REGEX,
  type MediaType,
  type PublicationStatus,
} from '#types/social'
import { createPostValidator, updatePostValidator } from '#validators/social'

function getSocialMediaDir(): string {
  return env.get('SOCIAL_MEDIA_DIR') || app.tmpPath('social-media')
}

function serializePost(post: Publication) {
  return {
    id: post.id,
    templateId: post.templateId,
    mediaIds: post.mediaIds,
    mediaType: post.mediaType,
    platform: post.platform,
    caption: post.caption,
    sceneJson: post.sceneJson,
    renderedMediaPath: post.renderedMediaPath,
    renderedUrl: buildRenderedUrl(post.renderedMediaPath, post.status),
    status: post.status,
    scheduledFor: post.scheduledFor?.toISO() ?? null,
    externalPostId: post.externalPostId,
    publishedAt: post.publishedAt?.toISO() ?? null,
    createdAt: post.createdAt.toISO(),
  }
}

async function loadMediaAssetMap(
  mediaIds: string[],
  client?: TransactionClientContract
): Promise<Map<string, string>> {
  const mediaAssetMap = new Map<string, string>()
  if (mediaIds.length === 0) {
    return mediaAssetMap
  }
  const query = MediaCatalog.query(client ? { client } : undefined).whereIn('id', mediaIds)
  const mediaRows = await query
  for (const row of mediaRows) {
    if (row.immichAssetId) {
      mediaAssetMap.set(row.id, row.immichAssetId)
    }
  }
  return mediaAssetMap
}

export default class SocialPostsController {
  async index({ request, response }: HttpContext) {
    const statusParam = request.qs().status as string | undefined
    const query = Publication.query().orderBy('created_at', 'desc').limit(50)

    if (statusParam) {
      if (!PUBLICATION_STATUSES.includes(statusParam as PublicationStatus)) {
        return response.unprocessableEntity({ error: 'Invalid status filter' })
      }
      query.where('status', statusParam)
    }

    const posts = await query
    return response.ok({ items: posts.map(serializePost) })
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(createPostValidator)

    let template: SocialTemplate | null = null
    if (payload.templateSlug) {
      template = await SocialTemplate.findBy('slug', payload.templateSlug)
      if (!template) {
        return response.notFound({ error: `Template '${payload.templateSlug}' not found` })
      }
    }

    const mediaType: MediaType = payload.mediaType ?? template?.mediaType ?? 'image'
    const aspectRatio = template?.aspectRatio ?? (mediaType === 'video' ? '9:16' : '4:5')
    const mediaIds = payload.mediaIds ?? []

    const mediaAssetMap = await loadMediaAssetMap(mediaIds)

    let sceneJson: Record<string, unknown>
    if (payload.sceneJson) {
      const resolved = resolveSceneMediaUrls(payload.sceneJson, mediaAssetMap)
      const validation = validateSceneJson(resolved)
      if (!validation.ok) {
        return response.unprocessableEntity({ error: validation.error })
      }
      sceneJson = validation.value as unknown as Record<string, unknown>
    } else {
      const merged = mergeContentIntoLayout(
        template?.layoutJson ?? { scenes: [] },
        payload.content as ContentMergeInput | undefined,
        mediaAssetMap,
        {
          templateSlug: template?.slug ?? 'custom',
          mediaType,
          aspectRatio,
        }
      )
      const validation = validateSceneJson(merged)
      if (!validation.ok) {
        return response.unprocessableEntity({ error: validation.error })
      }
      sceneJson = validation.value as unknown as Record<string, unknown>
    }

    const scheduledFor = payload.scheduledFor ? DateTime.fromISO(payload.scheduledFor) : null
    if (scheduledFor && !scheduledFor.isValid) {
      return response.unprocessableEntity({ error: 'Invalid scheduledFor ISO timestamp' })
    }

    const post = await Publication.create({
      templateId: template?.id ?? null,
      mediaIds,
      mediaType,
      platform: payload.platform,
      caption: payload.caption ?? '',
      sceneJson,
      renderedMediaPath: null,
      status: PUBLICATION_STATUS.DRAFT,
      scheduledFor,
    })

    if (payload.renderNow) {
      try {
        const rendered = await renderPublicationAsset({
          mediaType: post.mediaType,
          sceneJson: post.sceneJson,
        })
        post.renderedMediaPath = rendered.outputFilename
        await post.save()
      } catch (err) {
        return response.badGateway({
          error: err instanceof Error ? err.message : 'Render failed',
          post: serializePost(post),
        })
      }
    }

    return response.created(serializePost(post))
  }

  async update({ params, request, response }: HttpContext) {
    const payload = await request.validateUsing(updatePostValidator)

    const parsedScheduledFor =
      payload.scheduledFor === undefined
        ? undefined
        : payload.scheduledFor
          ? DateTime.fromISO(payload.scheduledFor)
          : null
    if (parsedScheduledFor && !parsedScheduledFor.isValid) {
      return response.unprocessableEntity({ error: 'Invalid scheduledFor ISO timestamp' })
    }

    const parsedPublishedAt =
      payload.publishedAt === undefined
        ? undefined
        : payload.publishedAt
          ? DateTime.fromISO(payload.publishedAt)
          : null
    if (parsedPublishedAt && !parsedPublishedAt.isValid) {
      return response.unprocessableEntity({ error: 'Invalid publishedAt ISO timestamp' })
    }

    const result = await db.transaction(async (trx) => {
      const post = await Publication.query({ client: trx })
        .where('id', params.id)
        .forUpdate()
        .first()
      if (!post) {
        return { kind: 'not_found' as const }
      }

      let nextSceneJson = post.sceneJson
      if (payload.sceneJson) {
        const mediaAssetMap = await loadMediaAssetMap(post.mediaIds, trx)
        const resolved = resolveSceneMediaUrls(payload.sceneJson, mediaAssetMap)
        const validation = validateSceneJson(resolved)
        if (!validation.ok) {
          return { kind: 'validation_error' as const, error: validation.error }
        }
        nextSceneJson = validation.value as unknown as Record<string, unknown>
      }

      const nextStatus = payload.status ?? post.status
      // Only count media usage on the first transition to published
      const firstPublish =
        post.status !== PUBLICATION_STATUS.PUBLISHED &&
        post.publishedAt === null &&
        nextStatus === PUBLICATION_STATUS.PUBLISHED
      const publishedAt =
        parsedPublishedAt === undefined
          ? firstPublish
            ? DateTime.utc()
            : post.publishedAt
          : parsedPublishedAt

      post.useTransaction(trx)
      post.merge({
        status: nextStatus,
        caption: payload.caption ?? post.caption,
        sceneJson: nextSceneJson,
        renderedMediaPath:
          payload.renderedMediaPath === undefined
            ? post.renderedMediaPath
            : payload.renderedMediaPath,
        externalPostId:
          payload.externalPostId === undefined ? post.externalPostId : payload.externalPostId,
        scheduledFor: parsedScheduledFor === undefined ? post.scheduledFor : parsedScheduledFor,
        publishedAt,
      })
      await post.save()

      if (firstPublish) {
        await incrementUsageCounters(trx, post, publishedAt)
      }

      return { kind: 'ok' as const, post }
    })

    if (result.kind === 'not_found') {
      return response.notFound({ error: 'Publication not found' })
    }
    if (result.kind === 'validation_error') {
      return response.unprocessableEntity({ error: result.error })
    }

    return response.ok(serializePost(result.post))
  }

  async render({ params, response }: HttpContext) {
    const post = await Publication.find(params.id)
    if (!post) {
      return response.notFound({ error: 'Publication not found' })
    }

    try {
      const rendered = await renderPublicationAsset({
        mediaType: post.mediaType,
        sceneJson: post.sceneJson,
      })
      post.renderedMediaPath = rendered.outputFilename
      await post.save()
      return response.ok({
        ...serializePost(post),
        render: { bytes: rendered.bytes, durationMs: rendered.durationMs },
      })
    } catch (err) {
      return response.badGateway({
        error: err instanceof Error ? err.message : 'Render failed',
      })
    }
  }

  async serveMedia({ params, response }: HttpContext) {
    const filename = String(params.filename ?? '')
    if (!RENDERED_FILENAME_REGEX.test(filename)) {
      return response.notFound({ error: 'Not found' })
    }

    // Only expose rendered files for ready or published posts (never drafts)
    const post = await Publication.query()
      .where('rendered_media_path', filename)
      .whereIn('status', [...DOWNLOADABLE_PUBLICATION_STATUSES])
      .first()

    if (!post) {
      return response.notFound({ error: 'Not found' })
    }

    const filePath = join(getSocialMediaDir(), filename)
    if (!existsSync(filePath)) {
      return response.notFound({ error: 'File not found' })
    }

    const contentType = filename.toLowerCase().endsWith('.mp4') ? 'video/mp4' : 'image/png'
    response.header('content-type', contentType)
    response.header('cache-control', 'public, max-age=86400')
    return response.download(filePath)
  }
}
