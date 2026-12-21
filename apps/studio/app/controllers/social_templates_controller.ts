import type { HttpContext } from '@adonisjs/core/http'
import SocialTemplate from '#models/social_template'
import { validateSceneJson } from '@itineriaplan/social-templates/validator'
import {
  MEDIA_TYPES,
  TEMPLATE_STATUS,
  TEMPLATE_STATUSES,
  type MediaType,
  type TemplateStatus,
} from '#types/social'
import { createTemplateValidator, updateTemplateStatusValidator } from '#validators/social'

export function serializeTemplateSummary(template: SocialTemplate) {
  return {
    id: template.id,
    slug: template.slug,
    name: template.name,
    description: template.description,
    tags: template.tags,
    slots: template.slots,
    mediaType: template.mediaType,
    aspectRatio: template.aspectRatio,
    createdBy: template.createdBy,
    parentTemplateId: template.parentTemplateId,
    status: template.status,
    useCount: template.useCount,
    lastUsedAt: template.lastUsedAt?.toISO() ?? null,
    createdAt: template.createdAt.toISO(),
  }
}

export default class SocialTemplatesController {
  async index({ request, response }: HttpContext) {
    const qs = request.qs()

    const rawStatus = qs.status === undefined ? TEMPLATE_STATUS.ACTIVE : qs.status
    if (typeof rawStatus !== 'string' || !TEMPLATE_STATUSES.includes(rawStatus as TemplateStatus)) {
      return response.unprocessableEntity({ error: 'Invalid status filter' })
    }
    const status = rawStatus as TemplateStatus

    let mediaType: MediaType | undefined
    if (qs.mediaType !== undefined) {
      if (typeof qs.mediaType !== 'string' || !MEDIA_TYPES.includes(qs.mediaType as MediaType)) {
        return response.unprocessableEntity({ error: 'Invalid mediaType filter' })
      }
      mediaType = qs.mediaType as MediaType
    }

    let aspectRatio: string | undefined
    if (qs.aspectRatio !== undefined) {
      if (typeof qs.aspectRatio !== 'string') {
        return response.unprocessableEntity({ error: 'Invalid aspectRatio filter' })
      }
      const trimmed = qs.aspectRatio.trim()
      if (trimmed.length === 0 || trimmed.length > 16) {
        return response.unprocessableEntity({ error: 'Invalid aspectRatio filter' })
      }
      aspectRatio = trimmed
    }

    const query = SocialTemplate.query()
      .select(
        'id',
        'slug',
        'name',
        'description',
        'tags',
        'slots',
        'media_type',
        'aspect_ratio',
        'created_by',
        'parent_template_id',
        'status',
        'use_count',
        'last_used_at',
        'created_at'
      )
      .where('status', status)

    if (mediaType) {
      query.where('media_type', mediaType)
    }
    if (aspectRatio) {
      query.where('aspect_ratio', aspectRatio)
    }

    const templates = await query
      .orderBy('use_count', 'desc')
      .orderByRaw('last_used_at DESC NULLS LAST')
      .orderBy('created_at', 'desc')
      .limit(100)

    return response.ok({ items: templates.map(serializeTemplateSummary) })
  }

  async show({ params, response }: HttpContext) {
    const template = await SocialTemplate.findBy('slug', params.slug)
    if (!template) {
      return response.notFound({ error: 'Template not found' })
    }

    return response.ok({
      ...serializeTemplateSummary(template),
      layoutJson: template.layoutJson,
    })
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(createTemplateValidator)

    const validation = validateSceneJson(payload.layoutJson)
    if (!validation.ok) {
      return response.unprocessableEntity({ error: validation.error })
    }
    if (validation.value.mediaType !== payload.mediaType) {
      return response.unprocessableEntity({
        error: 'mediaType does not match layoutJson',
      })
    }
    if (validation.value.aspectRatio !== payload.aspectRatio) {
      return response.unprocessableEntity({
        error: 'aspectRatio does not match layoutJson',
      })
    }

    if (payload.parentTemplateId) {
      const parent = await SocialTemplate.find(payload.parentTemplateId)
      if (!parent) {
        return response.notFound({ error: 'Parent template not found' })
      }
    }

    let template: SocialTemplate
    try {
      template = await SocialTemplate.create({
        slug: payload.slug,
        name: payload.name,
        description: payload.description ?? '',
        tags: payload.tags ?? [],
        slots: payload.slots ?? [],
        mediaType: payload.mediaType,
        aspectRatio: payload.aspectRatio,
        layoutJson: validation.value as unknown as Record<string, unknown>,
        parentTemplateId: payload.parentTemplateId ?? null,
        createdBy: payload.createdBy ?? 'agent',
        status: TEMPLATE_STATUS.DRAFT,
      })
    } catch (err) {
      if ((err as { code?: string })?.code === '23505') {
        return response.conflict({ error: 'Template slug already exists' })
      }
      throw err
    }

    return response.created({
      ...serializeTemplateSummary(template),
      layoutJson: template.layoutJson,
    })
  }

  async updateStatus({ params, request, response }: HttpContext) {
    const payload = await request.validateUsing(updateTemplateStatusValidator)

    const template = await SocialTemplate.find(params.id)
    if (!template) {
      return response.notFound({ error: 'Template not found' })
    }

    template.status = payload.status
    await template.save()

    return response.ok(serializeTemplateSummary(template))
  }
}
