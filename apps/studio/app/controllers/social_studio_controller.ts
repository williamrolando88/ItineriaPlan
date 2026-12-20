import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import Publication from '#models/publication'
import { renderPublicationAsset } from '#services/renderer_client'
import { PUBLICATION_STATUSES, SOCIAL_PLATFORMS, type PublicationStatus } from '#types/social'

function buildRenderedUrl(filename: string | null): string | null {
  if (!filename) return null
  const baseUrl = env.get('APP_URL').replace(/\/+$/, '')
  return `${baseUrl}/social-media/${filename}`
}

function serializeStudioPost(post: Publication) {
  return {
    id: post.id,
    mediaIds: post.mediaIds,
    mediaType: post.mediaType,
    platform: post.platform,
    caption: post.caption,
    sceneJson: post.sceneJson,
    renderedMediaPath: post.renderedMediaPath,
    renderedUrl: buildRenderedUrl(post.renderedMediaPath),
    status: post.status,
    scheduledFor: post.scheduledFor?.toISO() ?? null,
    externalPostId: post.externalPostId,
    publishedAt: post.publishedAt?.toISO() ?? null,
    createdAt: post.createdAt.toISO(),
  }
}

export default class SocialStudioController {
  async index({ request, inertia }: HttpContext) {
    const rawStatus = String(request.qs().status ?? 'draft')
    const activeStatus: PublicationStatus = PUBLICATION_STATUSES.includes(
      rawStatus as PublicationStatus
    )
      ? (rawStatus as PublicationStatus)
      : 'draft'

    const [posts, countRows] = await Promise.all([
      Publication.query().where('status', activeStatus).orderBy('created_at', 'desc').limit(50),
      db.from('publications').select('status').count('* as total').groupBy('status'),
    ])

    const counts: Record<PublicationStatus, number> = {
      draft: 0,
      ready: 0,
      published: 0,
    }
    for (const row of countRows) {
      const s = row.status as PublicationStatus
      if (s in counts) {
        counts[s] = Number(row.total)
      }
    }

    return inertia.render('social/index', {
      activeStatus,
      counts,
      posts: posts.map(serializeStudioPost),
    })
  }

  async show({ params, inertia, response }: HttpContext) {
    const post = await Publication.find(params.id)
    if (!post) {
      return response.notFound({ error: 'Publicación no encontrada' })
    }

    return inertia.render('social/show', {
      post: serializeStudioPost(post),
    })
  }

  async update({ params, request, response, session }: HttpContext) {
    const post = await Publication.find(params.id)
    if (!post) {
      return response.notFound({ error: 'Publicación no encontrada' })
    }

    const caption = request.input('caption')
    const platform = request.input('platform')
    const sceneJson = request.input('sceneJson')

    if (typeof caption === 'string') {
      post.caption = caption
    }
    if (typeof platform === 'string' && SOCIAL_PLATFORMS.includes(platform as 'ig' | 'fb')) {
      post.platform = platform as 'ig' | 'fb'
    }
    if (sceneJson && typeof sceneJson === 'object' && !Array.isArray(sceneJson)) {
      post.sceneJson = sceneJson as Record<string, unknown>
    }

    await post.save()
    session.flash('success', 'Borrador guardado.')
    return response.redirect().back()
  }

  async renderApprove({ params, request, response, session }: HttpContext) {
    const post = await Publication.find(params.id)
    if (!post) {
      return response.notFound({ error: 'Publicación no encontrada' })
    }

    const caption = request.input('caption')
    const platform = request.input('platform')
    const sceneJson = request.input('sceneJson')

    if (typeof caption === 'string') {
      post.caption = caption
    }
    if (typeof platform === 'string' && SOCIAL_PLATFORMS.includes(platform as 'ig' | 'fb')) {
      post.platform = platform as 'ig' | 'fb'
    }
    if (sceneJson && typeof sceneJson === 'object' && !Array.isArray(sceneJson)) {
      post.sceneJson = sceneJson as Record<string, unknown>
    }

    await post.save()

    try {
      const rendered = await renderPublicationAsset({
        mediaType: post.mediaType,
        sceneJson: post.sceneJson,
      })
      post.renderedMediaPath = rendered.outputFilename
      post.status = 'ready'
      await post.save()
      session.flash('success', 'Render completado y aprobado para publicación.')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al renderizar'
      session.flash('error', `Cambios guardados, pero falló el render: ${message}`)
    }

    return response.redirect().back()
  }

  async markPublished({ params, response, session }: HttpContext) {
    const updated = await db.transaction(async (trx) => {
      const post = await Publication.query({ client: trx })
        .where('id', params.id)
        .forUpdate()
        .first()
      if (!post) {
        return null
      }

      const firstPublish = post.status !== 'published' && post.publishedAt === null
      const publishedAt = firstPublish ? DateTime.utc() : (post.publishedAt ?? DateTime.utc())

      post.useTransaction(trx)
      post.status = 'published'
      post.publishedAt = publishedAt
      await post.save()

      if (firstPublish && post.mediaIds.length > 0) {
        await trx
          .from('media_catalog')
          .whereIn('id', post.mediaIds)
          .update({
            last_used_at: publishedAt.toSQL(),
            use_count: trx.raw('use_count + 1'),
            updated_at: DateTime.utc().toSQL(),
          })
      }

      return post
    })

    if (!updated) {
      return response.notFound({ error: 'Publicación no encontrada' })
    }

    session.flash('success', 'Marcada como publicada y uso de fotos actualizado.')
    return response.redirect().back()
  }
}
