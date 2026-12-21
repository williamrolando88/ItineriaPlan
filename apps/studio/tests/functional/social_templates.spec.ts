import { randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import server from '@adonisjs/core/services/server'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import Publication from '#models/publication'
import SocialTemplate from '#models/social_template'
import User from '#models/user'
import { PUBLICATION_STATUS, TEMPLATE_STATUS } from '#types/social'

function getBaseUrl() {
  const addr = server.getNodeServer()?.address()
  if (!addr || typeof addr === 'string') {
    throw new Error('HTTP test server is not listening on a TCP port')
  }
  const host =
    addr.address === '::' || addr.address === '0.0.0.0'
      ? '127.0.0.1'
      : addr.address.includes(':')
        ? `[${addr.address}]`
        : addr.address
  return `http://${host}:${addr.port}`
}

function authHeaders(): Record<string, string> {
  const apiKey = env.get('SOCIAL_API_KEY')?.release()
  if (!apiKey) {
    throw new Error('SOCIAL_API_KEY must be set in test environment')
  }
  return {
    'authorization': `Bearer ${apiKey}`,
    'content-type': 'application/json',
    'accept': 'application/json',
  }
}

function makeV2Scene(options?: {
  mediaType?: 'image' | 'video'
  aspectRatio?: string
  text?: string
}) {
  const mediaType = options?.mediaType ?? 'image'
  const aspectRatio = options?.aspectRatio ?? (mediaType === 'video' ? '9:16' : '4:5')
  return {
    schemaVersion: 2,
    mediaType,
    aspectRatio,
    fps: 30,
    scenes: [
      {
        id: 'scene-1',
        durationSec: 1,
        transition: 'cut',
        background: { type: 'color', colorToken: 'surface-dark' },
        elements: [
          {
            id: 'headline',
            type: 'text',
            box: { x: 8, y: 70, w: 84, h: 15 },
            props: { text: options?.text ?? 'Titular de prueba', colorToken: 'surface-light' },
          },
        ],
      },
    ],
  }
}

interface TemplateInput {
  slug?: string
  name?: string
  description?: string
  tags?: string[]
  slots?: string[]
  mediaType?: 'image' | 'video'
  aspectRatio?: string
  layoutJson?: Record<string, unknown>
  createdBy?: 'human' | 'agent'
  status?: 'draft' | 'active' | 'archived'
  parentTemplateId?: string | null
}

async function createTemplateRow(input: TemplateInput = {}) {
  const suffix = randomUUID().slice(0, 8)
  const mediaType = input.mediaType ?? 'image'
  const aspectRatio = input.aspectRatio ?? (mediaType === 'video' ? '9:16' : '4:5')
  return SocialTemplate.create({
    slug: input.slug ?? `tpl-${suffix}`,
    name: input.name ?? `Plantilla ${suffix}`,
    description: input.description ?? '',
    tags: input.tags ?? [],
    slots: input.slots ?? [],
    mediaType,
    aspectRatio,
    layoutJson: input.layoutJson ?? makeV2Scene({ mediaType, aspectRatio }),
    createdBy: input.createdBy ?? 'human',
    status: input.status ?? TEMPLATE_STATUS.ACTIVE,
    parentTemplateId: input.parentTemplateId ?? null,
  })
}

async function createStudioSession(baseUrl: string) {
  const email = `studio-${randomUUID()}@itineriaplan.test`
  const password = 'secret-password-123'
  await User.create({ fullName: 'Operador Social', email, password })

  const cookies = new Map<string, string>()
  const request = async (method: string, path: string, body?: Record<string, unknown>) => {
    const headers: Record<string, string> = {}
    if (cookies.size > 0) {
      headers.cookie = [...cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ')
    }
    const xsrf = cookies.get('XSRF-TOKEN')
    if (xsrf && method !== 'GET') {
      headers['x-xsrf-token'] = decodeURIComponent(xsrf)
    }
    if (body) {
      headers['content-type'] = 'application/json'
    }

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'manual',
    })
    for (const raw of res.headers.getSetCookie()) {
      const [pair] = raw.split(';')
      const eqIdx = pair.indexOf('=')
      if (eqIdx > 0) {
        cookies.set(pair.slice(0, eqIdx).trim(), pair.slice(eqIdx + 1).trim())
      }
    }
    return res
  }

  const loginPage = await request('GET', '/login')
  if (loginPage.status !== 200) {
    throw new Error(`Login page returned ${loginPage.status}`)
  }
  const loginRes = await request('POST', '/login', { email, password })
  if (loginRes.status !== 302) {
    throw new Error(`Login returned ${loginRes.status}`)
  }

  return request
}

async function truncateAllTables() {
  const runTruncate = await testUtils.db().truncate()
  await runTruncate()
}

async function captureDbError(fn: () => Promise<unknown>) {
  try {
    await fn()
    return null
  } catch (err) {
    return err as { code?: string }
  }
}

test.group('Social templates catalog and lifecycle API', (group) => {
  group.each.setup(async () => {
    await truncateAllTables()
    return truncateAllTables
  })

  test('lists active templates by default, filters, validates query params, and omits layoutJson', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()

    await createTemplateRow({
      slug: 'active-image-4x5',
      mediaType: 'image',
      aspectRatio: '4:5',
      status: TEMPLATE_STATUS.ACTIVE,
    })
    await createTemplateRow({
      slug: 'active-image-1x1',
      mediaType: 'image',
      aspectRatio: '1:1',
      status: TEMPLATE_STATUS.ACTIVE,
    })
    await createTemplateRow({
      slug: 'active-video-9x16',
      mediaType: 'video',
      aspectRatio: '9:16',
      status: TEMPLATE_STATUS.ACTIVE,
    })
    await createTemplateRow({
      slug: 'draft-image-4x5',
      mediaType: 'image',
      aspectRatio: '4:5',
      status: TEMPLATE_STATUS.DRAFT,
    })
    await createTemplateRow({
      slug: 'archived-image-4x5',
      mediaType: 'image',
      aspectRatio: '4:5',
      status: TEMPLATE_STATUS.ARCHIVED,
    })

    const defaultRes = await fetch(`${baseUrl}/api/social/templates`, {
      headers: authHeaders(),
    })
    assert.equal(defaultRes.status, 200)
    const defaultBody = (await defaultRes.json()) as {
      items: Array<Record<string, unknown>>
    }
    assert.lengthOf(defaultBody.items, 3)
    assert.deepEqual(defaultBody.items.map((item) => item.slug).sort(), [
      'active-image-1x1',
      'active-image-4x5',
      'active-video-9x16',
    ])
    for (const item of defaultBody.items) {
      assert.notProperty(item, 'layoutJson')
      assert.property(item, 'useCount')
      assert.property(item, 'lastUsedAt')
    }

    const filterRes = await fetch(
      `${baseUrl}/api/social/templates?mediaType=image&aspectRatio=4:5&status=draft`,
      { headers: authHeaders() }
    )
    assert.equal(filterRes.status, 200)
    const filterBody = (await filterRes.json()) as {
      items: Array<Record<string, unknown>>
    }
    assert.lengthOf(filterBody.items, 1)
    assert.equal(filterBody.items[0].slug, 'draft-image-4x5')

    const archivedRes = await fetch(
      `${baseUrl}/api/social/templates?mediaType=image&aspectRatio=4:5&status=archived`,
      { headers: authHeaders() }
    )
    assert.equal(archivedRes.status, 200)
    const archivedBody = (await archivedRes.json()) as {
      items: Array<Record<string, unknown>>
    }
    assert.lengthOf(archivedBody.items, 1)
    assert.equal(archivedBody.items[0].slug, 'archived-image-4x5')

    const badStatus = await fetch(`${baseUrl}/api/social/templates?status=bogus`, {
      headers: authHeaders(),
    })
    assert.equal(badStatus.status, 422)

    const badMediaType = await fetch(`${baseUrl}/api/social/templates?mediaType=audio`, {
      headers: authHeaders(),
    })
    assert.equal(badMediaType.status, 422)

    const badAspectRatio = await fetch(
      `${baseUrl}/api/social/templates?aspectRatio=${encodeURIComponent('x'.repeat(17))}`,
      { headers: authHeaders() }
    )
    assert.equal(badAspectRatio.status, 422)
  })

  test('shows a full template by slug including layoutJson and returns 404 when missing', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    const layoutJson = makeV2Scene({ text: 'Detalle' })
    const template = await createTemplateRow({
      slug: 'detail-card',
      name: 'Detalle',
      description: 'Plantilla de detalle',
      tags: ['uno', 'dos'],
      slots: ['headline'],
      layoutJson,
    })

    const res = await fetch(`${baseUrl}/api/social/templates/detail-card`, {
      headers: authHeaders(),
    })
    assert.equal(res.status, 200)
    const body = (await res.json()) as Record<string, unknown>
    assert.equal(body.id, template.id)
    assert.equal(body.slug, 'detail-card')
    assert.equal(body.name, 'Detalle')
    assert.equal(body.description, 'Plantilla de detalle')
    assert.deepEqual(body.tags, ['uno', 'dos'])
    assert.deepEqual(body.slots, ['headline'])
    assert.deepEqual(body.layoutJson, layoutJson)

    const missing = await fetch(`${baseUrl}/api/social/templates/no-existe`, {
      headers: authHeaders(),
    })
    assert.equal(missing.status, 404)
  })

  test('creates draft templates with strict layout/media validation, parent check, and 409 on duplicate slug', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    const layoutJson = makeV2Scene({ text: 'Agente' })

    const createRes = await fetch(`${baseUrl}/api/social/templates`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        slug: 'agent-card',
        name: 'Agent Card',
        description: 'Creada por agente',
        tags: ['agente'],
        slots: ['headline'],
        mediaType: 'image',
        aspectRatio: '4:5',
        layoutJson,
      }),
    })
    assert.equal(createRes.status, 201)
    const created = (await createRes.json()) as Record<string, unknown>
    assert.equal(created.slug, 'agent-card')
    assert.equal(created.status, 'draft')
    assert.equal(created.createdBy, 'agent')
    assert.deepEqual(created.tags, ['agente'])
    assert.deepEqual(created.slots, ['headline'])
    assert.deepEqual(created.layoutJson, layoutJson)

    const invalidLayout = await fetch(`${baseUrl}/api/social/templates`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        slug: 'bad-layout',
        name: 'Bad Layout',
        mediaType: 'image',
        aspectRatio: '4:5',
        layoutJson: { schemaVersion: 2 },
      }),
    })
    assert.equal(invalidLayout.status, 422)

    const mediaMismatch = await fetch(`${baseUrl}/api/social/templates`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        slug: 'mismatch-media',
        name: 'Mismatch Media',
        mediaType: 'video',
        aspectRatio: '9:16',
        layoutJson,
      }),
    })
    assert.equal(mediaMismatch.status, 422)

    const aspectMismatch = await fetch(`${baseUrl}/api/social/templates`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        slug: 'mismatch-aspect',
        name: 'Mismatch Aspect',
        mediaType: 'image',
        aspectRatio: '1:1',
        layoutJson,
      }),
    })
    assert.equal(aspectMismatch.status, 422)

    const systemCreator = await fetch(`${baseUrl}/api/social/templates`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        slug: 'system-card',
        name: 'System Card',
        mediaType: 'image',
        aspectRatio: '4:5',
        layoutJson,
        createdBy: 'system',
      }),
    })
    assert.equal(systemCreator.status, 422)

    const missingParent = await fetch(`${baseUrl}/api/social/templates`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        slug: 'orphan-card',
        name: 'Orphan Card',
        mediaType: 'image',
        aspectRatio: '4:5',
        layoutJson,
        parentTemplateId: randomUUID(),
      }),
    })
    assert.equal(missingParent.status, 404)

    const duplicate = await fetch(`${baseUrl}/api/social/templates`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        slug: 'agent-card',
        name: 'Duplicate Card',
        mediaType: 'image',
        aspectRatio: '4:5',
        layoutJson,
      }),
    })
    assert.equal(duplicate.status, 409)

    const parent = await createTemplateRow({ slug: 'parent-card' })
    const childRes = await fetch(`${baseUrl}/api/social/templates`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        slug: 'child-card',
        name: 'Child Card',
        mediaType: 'image',
        aspectRatio: '4:5',
        layoutJson,
        parentTemplateId: parent.id,
        createdBy: 'human',
      }),
    })
    assert.equal(childRes.status, 201)
    const child = (await childRes.json()) as Record<string, unknown>
    assert.equal(child.parentTemplateId, parent.id)
    assert.equal(child.createdBy, 'human')
    assert.equal(child.status, 'draft')
  })

  test('enforces created_by and status CHECK constraints at the database level', async ({
    assert,
  }) => {
    const layoutJson = makeV2Scene()

    const createdByError = await captureDbError(() =>
      db.table('social_templates').insert({
        slug: `check-created-${randomUUID().slice(0, 8)}`,
        name: 'Check Created',
        media_type: 'image',
        aspect_ratio: '4:5',
        layout_json: JSON.stringify(layoutJson),
        created_by: 'system',
      })
    )
    assert.isNotNull(createdByError)
    assert.equal(createdByError?.code, '23514')

    const statusError = await captureDbError(() =>
      db.table('social_templates').insert({
        slug: `check-status-${randomUUID().slice(0, 8)}`,
        name: 'Check Status',
        media_type: 'image',
        aspect_ratio: '4:5',
        layout_json: JSON.stringify(layoutJson),
        created_by: 'human',
        status: 'bogus',
      })
    )
    assert.isNotNull(statusError)
    assert.equal(statusError?.code, '23514')
  })

  test('transitions template status through API and Studio routes', async ({ assert }) => {
    const baseUrl = getBaseUrl()
    const template = await createTemplateRow({
      slug: 'status-card',
      status: TEMPLATE_STATUS.DRAFT,
    })

    const activateRes = await fetch(`${baseUrl}/api/social/templates/${template.id}/status`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status: 'active' }),
    })
    assert.equal(activateRes.status, 200)
    const activated = (await activateRes.json()) as Record<string, unknown>
    assert.equal(activated.status, 'active')
    await template.refresh()
    assert.equal(template.status, 'active')

    const archiveRes = await fetch(`${baseUrl}/api/social/templates/${template.id}/status`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status: 'archived' }),
    })
    assert.equal(archiveRes.status, 200)
    const archived = (await archiveRes.json()) as Record<string, unknown>
    assert.equal(archived.status, 'archived')

    const invalidRes = await fetch(`${baseUrl}/api/social/templates/${template.id}/status`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status: 'bogus' }),
    })
    assert.equal(invalidRes.status, 422)

    const missingRes = await fetch(`${baseUrl}/api/social/templates/${randomUUID()}/status`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status: 'active' }),
    })
    assert.equal(missingRes.status, 404)

    const request = await createStudioSession(baseUrl)
    const studioActivate = await request('POST', `/social/templates/${template.id}/status`, {
      status: 'active',
    })
    assert.equal(studioActivate.status, 302)
    await template.refresh()
    assert.equal(template.status, 'active')

    const studioArchive = await request('POST', `/social/templates/${template.id}/status`, {
      status: 'archived',
    })
    assert.equal(studioArchive.status, 302)
    await template.refresh()
    assert.equal(template.status, 'archived')

    const studioInvalid = await request('POST', `/social/templates/${template.id}/status`, {
      status: 'draft',
    })
    assert.equal(studioInvalid.status, 302)
    await template.refresh()
    assert.equal(template.status, 'archived')
  })
})

test.group('Seeded default social templates', () => {
  test('seeds human active defaults with Spanish description, tags, and slots', async ({
    assert,
  }) => {
    const ace = await app.container.make('ace')
    const command = await ace.exec('migration:fresh', [])
    if (command.exitCode) {
      throw command.error ?? new Error('migration:fresh failed')
    }

    const postCard = await SocialTemplate.findByOrFail('slug', 'post-card-4x5')
    assert.equal(postCard.createdBy, 'human')
    assert.equal(postCard.status, 'active')
    assert.include(postCard.description, 'Tarjeta editorial')
    assert.deepEqual(postCard.tags, ['editorial', 'destino', 'imagen'])
    assert.deepEqual(postCard.slots, ['headline', 'subheadline', 'mediaId'])

    const reel = await SocialTemplate.findByOrFail('slug', 'reel-3-scenes-9x16')
    assert.equal(reel.createdBy, 'human')
    assert.equal(reel.status, 'active')
    assert.include(reel.description, 'Reel vertical')
    assert.deepEqual(reel.tags, ['reel', 'itinerario', 'video'])
    assert.deepEqual(reel.slots, ['headline', 'cta', 'mediaId'])

    await truncateAllTables()
  })
})

test.group('Studio template promotion and usage tracking', (group) => {
  group.each.setup(async () => {
    await truncateAllTables()
    return truncateAllTables
  })

  test('promotes a custom post into a human template, supports flushed sceneJson, and rejects duplicates or linked posts', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    const request = await createStudioSession(baseUrl)

    const post = await Publication.create({
      templateId: null,
      mediaIds: [],
      mediaType: 'image',
      platform: 'ig',
      caption: 'Personalizado',
      sceneJson: makeV2Scene({ text: 'Original' }),
      renderedMediaPath: null,
      status: PUBLICATION_STATUS.DRAFT,
    })

    const promoteRes = await request('POST', `/social/${post.id}/promote-template`, {
      slug: 'promoted-card',
      name: 'Promovida',
      description: 'Desde Studio',
      status: 'active',
    })
    assert.equal(promoteRes.status, 302)

    const template = await SocialTemplate.findByOrFail('slug', 'promoted-card')
    assert.equal(template.createdBy, 'human')
    assert.equal(template.status, 'active')
    assert.equal(template.description, 'Desde Studio')
    assert.deepEqual(template.tags, [])
    assert.deepEqual(template.slots, ['headline'])
    assert.deepEqual(template.layoutJson, post.sceneJson)
    await post.refresh()
    assert.equal(post.templateId, template.id)

    const flushedScene = makeV2Scene({ text: 'Enviado al vuelo' })
    const flushedPost = await Publication.create({
      templateId: null,
      mediaIds: [],
      mediaType: 'image',
      platform: 'ig',
      caption: 'Con cambios sin guardar',
      sceneJson: makeV2Scene({ text: 'Viejo' }),
      renderedMediaPath: null,
      status: PUBLICATION_STATUS.DRAFT,
    })
    const flushedRes = await request('POST', `/social/${flushedPost.id}/promote-template`, {
      slug: 'promoted-flushed',
      name: 'Flushed',
      sceneJson: flushedScene,
    })
    assert.equal(flushedRes.status, 302)
    const flushedTemplate = await SocialTemplate.findByOrFail('slug', 'promoted-flushed')
    assert.equal(flushedTemplate.status, 'active')
    assert.deepEqual(flushedTemplate.layoutJson, flushedScene)
    await flushedPost.refresh()
    assert.equal(flushedPost.templateId, flushedTemplate.id)
    assert.deepEqual(flushedPost.sceneJson, flushedScene)

    const duplicatePost = await Publication.create({
      templateId: null,
      mediaIds: [],
      mediaType: 'image',
      platform: 'ig',
      caption: 'Duplicado',
      sceneJson: makeV2Scene({ text: 'Duplicado' }),
      renderedMediaPath: null,
      status: PUBLICATION_STATUS.DRAFT,
    })
    const duplicateRes = await request('POST', `/social/${duplicatePost.id}/promote-template`, {
      slug: 'promoted-card',
      name: 'Otra Promovida',
    })
    assert.equal(duplicateRes.status, 302)
    const existingTemplate = await SocialTemplate.findBy('slug', 'promoted-card')
    assert.equal(existingTemplate?.id, template.id)
    await duplicatePost.refresh()
    assert.isNull(duplicatePost.templateId)

    const linkedRes = await request('POST', `/social/${post.id}/promote-template`, {
      slug: 'linked-again',
      name: 'No debería crearse',
    })
    assert.equal(linkedRes.status, 302)
    assert.isNull(await SocialTemplate.findBy('slug', 'linked-again'))

    const mismatchRes = await request('POST', `/social/${flushedPost.id}/promote-template`, {
      slug: 'never-created',
      name: 'No debería crearse',
      sceneJson: makeV2Scene({ mediaType: 'video', aspectRatio: '9:16' }),
    })
    assert.equal(mismatchRes.status, 302)
    assert.isNull(await SocialTemplate.findBy('slug', 'never-created'))
  })

  test('promotes a media post into a sanitized template skeleton with deduplicated slots', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    const request = await createStudioSession(baseUrl)
    const assetId = randomUUID()
    const imageUrl = `/api/internal/immich/${assetId}/original`

    const sourceScene = {
      schemaVersion: 2,
      mediaType: 'image',
      aspectRatio: '4:5',
      fps: 30,
      scenes: [
        {
          id: 'scene-1',
          durationSec: 1,
          transition: 'cut',
          background: { type: 'media', imageUrl, colorToken: 'brand-primary' },
          elements: [
            {
              id: 'headline',
              type: 'text',
              box: { x: 8, y: 70, w: 84, h: 15 },
              props: { text: 'Titular', colorToken: 'surface-light' },
            },
            {
              id: 'cta',
              type: 'badge',
              box: { x: 8, y: 88, w: 40, h: 8 },
              props: { text: 'Reserva', colorToken: 'brand-primary' },
            },
            {
              id: 'divider',
              type: 'divider',
              box: { x: 8, y: 65, w: 84, h: 2 },
              props: { colorToken: 'brand-border' },
            },
            {
              id: 'photo',
              type: 'image',
              box: { x: 0, y: 0, w: 100, h: 100 },
              props: { imageUrl },
            },
          ],
        },
        {
          id: 'scene-2',
          durationSec: 1,
          transition: 'fade',
          background: { type: 'media', imageUrl },
          elements: [
            {
              id: 'headline',
              type: 'text',
              box: { x: 8, y: 70, w: 84, h: 15 },
              props: { text: 'Segundo titular', colorToken: 'surface-light' },
            },
            {
              id: 'tips',
              type: 'list',
              box: { x: 8, y: 20, w: 84, h: 40 },
              props: { items: ['Uno', 'Dos'], colorToken: 'surface-light' },
            },
          ],
        },
      ],
    }

    const post = await Publication.create({
      templateId: null,
      mediaIds: [],
      mediaType: 'image',
      platform: 'ig',
      caption: 'Con media',
      sceneJson: sourceScene,
      renderedMediaPath: null,
      status: PUBLICATION_STATUS.DRAFT,
    })

    const promoteRes = await request('POST', `/social/${post.id}/promote-template`, {
      slug: 'sanitized-media',
      name: 'Sanitizada',
      status: 'active',
    })
    assert.equal(promoteRes.status, 302)

    const template = await SocialTemplate.findByOrFail('slug', 'sanitized-media')
    assert.lengthOf(template.slots, 4)
    assert.sameMembers(template.slots, ['mediaId', 'headline', 'cta', 'tips'])
    assert.notInclude(template.slots, 'divider')
    assert.notInclude(template.slots, 'photo')

    const layout = template.layoutJson as {
      scenes: Array<{
        background: Record<string, unknown>
        elements: Array<{ type: string }>
      }>
    }
    assert.lengthOf(layout.scenes, 2)
    assert.deepEqual(layout.scenes[0].background, {
      type: 'color',
      colorToken: 'brand-primary',
    })
    assert.deepEqual(layout.scenes[1].background, {
      type: 'color',
      colorToken: 'surface-dark',
    })
    for (const scene of layout.scenes) {
      assert.notProperty(scene.background, 'imageUrl')
      assert.notProperty(scene.background, 'mediaId')
      assert.notInclude(
        scene.elements.map((el) => el.type),
        'image'
      )
    }

    await post.refresh()
    assert.equal(post.templateId, template.id)
    assert.deepEqual(post.sceneJson, sourceScene)
    const persisted = post.sceneJson as {
      scenes: Array<{
        background: { type: string; imageUrl?: string }
        elements: Array<{ type: string }>
      }>
    }
    assert.equal(persisted.scenes[0].background.type, 'media')
    assert.equal(persisted.scenes[0].background.imageUrl, imageUrl)
    assert.include(
      persisted.scenes[0].elements.map((el) => el.type),
      'image'
    )
  })

  test('rejects merged post layouts that fail validation without creating a publication', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    const headers = authHeaders()
    const before = await db.from('publications').count('* as total')

    const res = await fetch(`${baseUrl}/api/social/posts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        platform: 'ig',
        mediaType: 'image',
        caption: 'Sin contenido ni plantilla',
      }),
    })
    assert.equal(res.status, 422)

    const after = await db.from('publications').count('* as total')
    assert.equal(Number(after[0].total), Number(before[0].total))
  })

  test('increments template use_count and last_used_at exactly once on Studio publish', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    const request = await createStudioSession(baseUrl)
    const template = await createTemplateRow({ slug: 'studio-used' })
    const post = await Publication.create({
      templateId: template.id,
      mediaIds: [],
      mediaType: 'image',
      platform: 'ig',
      caption: 'Publicado en Studio',
      sceneJson: makeV2Scene(),
      renderedMediaPath: null,
      status: PUBLICATION_STATUS.DRAFT,
    })

    const firstRes = await request('POST', `/social/${post.id}/mark-published`, {})
    assert.equal(firstRes.status, 302)
    await template.refresh()
    assert.equal(template.useCount, 1)
    assert.isNotNull(template.lastUsedAt)
    const firstUsedAt = template.lastUsedAt?.toISO()

    const secondRes = await request('POST', `/social/${post.id}/mark-published`, {})
    assert.equal(secondRes.status, 302)
    await template.refresh()
    assert.equal(template.useCount, 1)
    assert.equal(template.lastUsedAt?.toISO(), firstUsedAt)
  })

  test('increments template usage once via API publish and allows draft templateSlug on POST /api/social/posts', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    const headers = authHeaders()
    const template = await createTemplateRow({ slug: 'api-used' })
    const post = await Publication.create({
      templateId: template.id,
      mediaIds: [],
      mediaType: 'image',
      platform: 'ig',
      caption: 'Publicado por API',
      sceneJson: makeV2Scene(),
      renderedMediaPath: null,
      status: PUBLICATION_STATUS.DRAFT,
    })

    const firstRes = await fetch(`${baseUrl}/api/social/posts/${post.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'published' }),
    })
    assert.equal(firstRes.status, 200)
    await template.refresh()
    assert.equal(template.useCount, 1)
    assert.isNotNull(template.lastUsedAt)
    const firstUsedAt = template.lastUsedAt?.toISO()

    const secondRes = await fetch(`${baseUrl}/api/social/posts/${post.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'published' }),
    })
    assert.equal(secondRes.status, 200)

    const draftRes = await fetch(`${baseUrl}/api/social/posts/${post.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'draft' }),
    })
    assert.equal(draftRes.status, 200)
    const republishRes = await fetch(`${baseUrl}/api/social/posts/${post.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'published' }),
    })
    assert.equal(republishRes.status, 200)

    await template.refresh()
    assert.equal(template.useCount, 1)
    assert.equal(template.lastUsedAt?.toISO(), firstUsedAt)

    const draftTemplateRes = await fetch(`${baseUrl}/api/social/templates`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'draft-template-for-post',
        name: 'Borrador',
        mediaType: 'image',
        aspectRatio: '4:5',
        layoutJson: makeV2Scene({ text: 'Borrador' }),
      }),
    })
    assert.equal(draftTemplateRes.status, 201)
    const draftTemplate = (await draftTemplateRes.json()) as { id: string; status: string }
    assert.equal(draftTemplate.status, 'draft')

    const draftPostRes = await fetch(`${baseUrl}/api/social/posts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        templateSlug: 'draft-template-for-post',
        platform: 'ig',
        caption: 'Usa plantilla borrador',
        content: { scenes: [{ headline: 'Desde borrador' }] },
      }),
    })
    assert.equal(draftPostRes.status, 201)
    const draftPost = (await draftPostRes.json()) as { templateId: string; status: string }
    assert.equal(draftPost.templateId, draftTemplate.id)
    assert.equal(draftPost.status, 'draft')
  })
})
