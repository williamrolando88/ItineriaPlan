import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import Publication from '#models/publication'
import SocialTemplate from '#models/social_template'
import { serializeTemplateSummary } from '#controllers/social_templates_controller'
import { buildRenderedUrl, renderPublicationAsset } from '#services/renderer_client'
import { incrementUsageCounters } from '#services/social_usage'
import { isBrandColorToken, validateSceneJson } from '@itineriaplan/social-templates/validator'
import {
  PUBLICATION_STATUS,
  PUBLICATION_STATUSES,
  SOCIAL_PLATFORMS,
  TEMPLATE_STATUS,
  type PublicationStatus,
  type SocialPlatform,
} from '#types/social'
import { promoteTemplateValidator } from '#validators/social'

function serializeStudioPost(post: Publication, options?: { includeTemplate?: boolean }) {
  return {
    id: post.id,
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
    ...(options?.includeTemplate
      ? {
          template: post.template ? serializeTemplateSummary(post.template) : null,
        }
      : {}),
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function deriveTemplateSlots(sceneJson: Record<string, unknown>): string[] {
  const slots = new Set<string>()
  const scenes = Array.isArray(sceneJson.scenes) ? sceneJson.scenes : []
  for (const scene of scenes) {
    if (!isPlainObject(scene)) continue
    const background = isPlainObject(scene.background) ? scene.background : undefined
    if (background?.type === 'media') {
      slots.add('mediaId')
    }
    const elements = Array.isArray(scene.elements) ? scene.elements : []
    for (const el of elements) {
      if (!isPlainObject(el)) continue
      const type = el.type
      if (type !== 'text' && type !== 'badge' && type !== 'list') continue
      if (typeof el.id === 'string' && el.id.trim().length > 0) {
        slots.add(el.id)
      }
    }
  }
  return [...slots]
}

function sanitizeTemplateSkeleton(sceneJson: Record<string, unknown>): Record<string, unknown> {
  const cloned = structuredClone(sceneJson)
  const scenes = Array.isArray(cloned.scenes) ? cloned.scenes : []
  for (const scene of scenes) {
    if (!isPlainObject(scene)) continue
    const background = isPlainObject(scene.background) ? scene.background : undefined
    const colorToken =
      typeof background?.colorToken === 'string' && isBrandColorToken(background.colorToken)
        ? background.colorToken
        : 'surface-dark'
    scene.background = { type: 'color', colorToken }
    if (Array.isArray(scene.elements)) {
      scene.elements = scene.elements.filter((el) => !(isPlainObject(el) && el.type === 'image'))
    }
  }
  return cloned
}

function applyDraftChanges(post: Publication, request: HttpContext['request']): string | null {
  const caption = request.input('caption')
  const platform = request.input('platform')
  const sceneJson = request.input('sceneJson')

  if (sceneJson !== undefined) {
    const validation = validateSceneJson(sceneJson)
    if (!validation.ok) {
      return validation.error
    }
    post.sceneJson = validation.value as unknown as Record<string, unknown>
  }

  if (typeof caption === 'string') {
    post.caption = caption
  }
  if (typeof platform === 'string' && SOCIAL_PLATFORMS.includes(platform as SocialPlatform)) {
    post.platform = platform as SocialPlatform
  }

  return null
}

export default class SocialStudioController {
  async index({ request, inertia }: HttpContext) {
    const rawStatus = String(request.qs().status ?? PUBLICATION_STATUS.DRAFT)
    const activeStatus: PublicationStatus = PUBLICATION_STATUSES.includes(
      rawStatus as PublicationStatus
    )
      ? (rawStatus as PublicationStatus)
      : PUBLICATION_STATUS.DRAFT

    const [posts, countRows] = await Promise.all([
      Publication.query().where('status', activeStatus).orderBy('created_at', 'desc').limit(50),
      db.from('publications').select('status').count('* as total').groupBy('status'),
    ])

    const counts: Record<PublicationStatus, number> = {
      [PUBLICATION_STATUS.DRAFT]: 0,
      [PUBLICATION_STATUS.READY]: 0,
      [PUBLICATION_STATUS.PUBLISHED]: 0,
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
      posts: posts.map((post) => serializeStudioPost(post)),
      canSyncImmich: Boolean(env.get('N8N_SOCIAL_DIGEST_WEBHOOK_URL')),
    })
  }

  async syncImmich({ response, session }: HttpContext) {
    const webhookUrl = env.get('N8N_SOCIAL_DIGEST_WEBHOOK_URL')
    if (!webhookUrl) {
      session.flash('error', 'Webhook de sincronización Immich no configurado.')
      return response.redirect().back()
    }

    const headers: Record<string, string> = { 'content-type': 'application/json' }
    const apiKey = env.get('SOCIAL_API_KEY')?.release()
    if (apiKey) {
      headers.authorization = `Bearer ${apiKey}`
    }

    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ trigger: 'studio' }),
        signal: AbortSignal.timeout(15_000),
      })
      if (!res.ok) {
        session.flash('error', `Error al disparar sincronización Immich (${res.status}).`)
      } else {
        session.flash('success', 'Sincronización de Immich iniciada en n8n.')
      }
    } catch {
      session.flash('error', 'No se pudo conectar con n8n para sincronizar Immich.')
    }

    return response.redirect().back()
  }

  async show({ params, inertia, response }: HttpContext) {
    const post = await Publication.query().where('id', params.id).preload('template').first()
    if (!post) {
      return response.notFound({ error: 'Publicación no encontrada' })
    }

    return inertia.render('social/show', {
      post: serializeStudioPost(post, { includeTemplate: true }),
    })
  }

  async update({ params, request, response, session }: HttpContext) {
    const post = await Publication.find(params.id)
    if (!post) {
      return response.notFound({ error: 'Publicación no encontrada' })
    }

    const draftError = applyDraftChanges(post, request)
    if (draftError) {
      session.flash('error', draftError)
      return response.redirect().back()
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

    const draftError = applyDraftChanges(post, request)
    if (draftError) {
      session.flash('error', draftError)
      return response.redirect().back()
    }

    await post.save()

    try {
      const rendered = await renderPublicationAsset({
        mediaType: post.mediaType,
        sceneJson: post.sceneJson,
      })
      post.renderedMediaPath = rendered.outputFilename
      post.status = PUBLICATION_STATUS.READY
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

      const firstPublish = post.status !== PUBLICATION_STATUS.PUBLISHED && post.publishedAt === null
      const publishedAt = firstPublish ? DateTime.utc() : (post.publishedAt ?? DateTime.utc())

      post.useTransaction(trx)
      post.status = PUBLICATION_STATUS.PUBLISHED
      post.publishedAt = publishedAt
      await post.save()

      if (firstPublish) {
        await incrementUsageCounters(trx, post, publishedAt)
      }

      return post
    })

    if (!updated) {
      return response.notFound({ error: 'Publicación no encontrada' })
    }

    session.flash('success', 'Marcada como publicada y uso de fotos actualizado.')
    return response.redirect().back()
  }

  async updateTemplateStatus({ params, request, response, session }: HttpContext) {
    const status = String(request.input('status') ?? '')
    if (status !== TEMPLATE_STATUS.ACTIVE && status !== TEMPLATE_STATUS.ARCHIVED) {
      session.flash('error', 'Estado de plantilla inválido.')
      return response.redirect().back()
    }

    const template = await SocialTemplate.find(params.id)
    if (!template) {
      return response.notFound({ error: 'Plantilla no encontrada' })
    }

    template.status = status
    await template.save()
    session.flash('success', status === 'active' ? 'Plantilla activada.' : 'Plantilla archivada.')
    return response.redirect().back()
  }

  async promoteTemplate({ params, request, response, session }: HttpContext) {
    const payload = await request.validateUsing(promoteTemplateValidator).catch(() => null)
    if (!payload) {
      session.flash('error', 'Datos de plantilla inválidos.')
      return response.redirect().back()
    }

    const result = await db.transaction(async (trx) => {
      const post = await Publication.query({ client: trx })
        .where('id', params.id)
        .forUpdate()
        .first()
      if (!post) {
        return { kind: 'not_found' as const }
      }
      if (post.templateId !== null) {
        return {
          kind: 'error' as const,
          message: 'Esta publicación ya está vinculada a una plantilla.',
        }
      }

      const rawScene = payload.sceneJson ?? post.sceneJson
      const validation = validateSceneJson(rawScene)
      if (!validation.ok) {
        return { kind: 'error' as const, message: validation.error }
      }
      if (validation.value.mediaType !== post.mediaType) {
        return {
          kind: 'error' as const,
          message: 'El tipo de medio del diseño no coincide con la publicación.',
        }
      }

      const validatedPostScene = validation.value as unknown as Record<string, unknown>
      const slots = deriveTemplateSlots(validatedPostScene)
      const templateLayout = sanitizeTemplateSkeleton(validatedPostScene)
      const templateValidation = validateSceneJson(templateLayout)
      if (!templateValidation.ok) {
        return { kind: 'error' as const, message: templateValidation.error }
      }

      let template: SocialTemplate
      try {
        template = await SocialTemplate.create(
          {
            slug: payload.slug,
            name: payload.name,
            description: payload.description ?? '',
            tags: [],
            slots,
            mediaType: templateValidation.value.mediaType,
            aspectRatio: templateValidation.value.aspectRatio,
            layoutJson: templateValidation.value as unknown as Record<string, unknown>,
            createdBy: 'human',
            status: payload.status ?? TEMPLATE_STATUS.ACTIVE,
            parentTemplateId: null,
          },
          { client: trx }
        )
      } catch (err) {
        if ((err as { code?: string })?.code === '23505') {
          return { kind: 'error' as const, message: 'Ya existe una plantilla con ese slug.' }
        }
        throw err
      }

      post.useTransaction(trx)
      post.templateId = template.id
      if (payload.sceneJson) {
        post.sceneJson = validatedPostScene
      }
      await post.save()

      return { kind: 'ok' as const, template }
    })

    if (result.kind === 'not_found') {
      return response.notFound({ error: 'Publicación no encontrada' })
    }
    if (result.kind === 'error') {
      session.flash('error', result.message)
      return response.redirect().back()
    }

    session.flash('success', 'Plantilla creada y vinculada.')
    return response.redirect().back()
  }
}
