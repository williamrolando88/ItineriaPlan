import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import server from '@adonisjs/core/services/server'
import testUtils from '@adonisjs/core/services/test_utils'
import env from '#start/env'
import MediaCatalog from '#models/media_catalog'
import Publication from '#models/publication'
import SocialTemplate from '#models/social_template'
import User from '#models/user'
import { EMBEDDING_DIMENSIONS, PUBLICATION_STATUS } from '#types/social'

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

function unitVector(hotIndex: number): number[] {
  const vec = new Array<number>(EMBEDDING_DIMENSIONS).fill(0)
  vec[hotIndex] = 1
  return vec
}

test.group('Social pipeline API (pgvector RAG, posts, and media serving)', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('enforces Bearer auth, upserts media, ranks via pgvector cosine search, and tracks publication usage', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    const apiKey = env.get('SOCIAL_API_KEY')?.release()
    assert.isString(apiKey, 'SOCIAL_API_KEY must be set in test environment')

    const authHeaders = {
      'authorization': `Bearer ${apiKey}`,
      'content-type': 'application/json',
      'accept': 'application/json',
    }

    // 1. Auth boundary
    const noAuth = await fetch(`${baseUrl}/api/social/posts`)
    assert.equal(noAuth.status, 401)

    const badAuth = await fetch(`${baseUrl}/api/social/posts`, {
      headers: { authorization: 'Bearer wrong-key' },
    })
    assert.equal(badAuth.status, 401)

    // 2. Rejects wrong embedding dimension
    const badEmbed = await fetch(`${baseUrl}/api/social/media`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        source: 'immich',
        tags: ['cuenca'],
        story: 'Test',
        embedding: [0.1, 0.2],
        aspectRatio: '4:5',
      }),
    })
    assert.equal(badEmbed.status, 422)

    // 3. Upsert two Immich media assets (orthogonal 1536-dim vectors)
    const assetCuenca = randomUUID()
    const assetQuito = randomUUID()

    const m1Res = await fetch(`${baseUrl}/api/social/media`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        immichAssetId: assetCuenca,
        source: 'immich',
        tags: ['cuenca', 'catedral'],
        story: 'Atardecer frente a la catedral nueva de Cuenca.',
        embedding: unitVector(0),
        aspectRatio: '9:16',
        location: 'Cuenca, Ecuador',
      }),
    })
    assert.equal(m1Res.status, 201)
    const media1 = (await m1Res.json()) as { id: string; story: string }

    // Upsert same immichAssetId updates instead of duplicating
    const m1UpdateRes = await fetch(`${baseUrl}/api/social/media`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        immichAssetId: assetCuenca,
        source: 'immich',
        tags: ['cuenca', 'catedral', 'atardecer'],
        story: 'Historia actualizada de Cuenca.',
        embedding: unitVector(0),
        aspectRatio: '9:16',
        location: 'Cuenca, Ecuador',
      }),
    })
    assert.equal(m1UpdateRes.status, 200)
    const media1Updated = (await m1UpdateRes.json()) as { id: string; story: string }
    assert.equal(media1Updated.id, media1.id)
    assert.equal(media1Updated.story, 'Historia actualizada de Cuenca.')

    const m2Res = await fetch(`${baseUrl}/api/social/media`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        immichAssetId: assetQuito,
        source: 'immich',
        tags: ['quito', 'teleferico'],
        story: 'Vista panorámica desde el teleférico de Quito.',
        embedding: unitVector(1),
        aspectRatio: '9:16',
        location: 'Quito, Ecuador',
      }),
    })
    assert.equal(m2Res.status, 201)
    const media2 = (await m2Res.json()) as { id: string }

    // 4. pgvector RAG search ranks Cuenca first for unitVector(0)
    const searchRes = await fetch(`${baseUrl}/api/social/media/search`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        embedding: unitVector(0),
        aspectRatio: '9:16',
        excludeUsedDays: 60,
        limit: 5,
      }),
    })
    assert.equal(searchRes.status, 200)
    const searchBody = (await searchRes.json()) as {
      items: Array<{ id: string; score: number }>
    }
    assert.lengthOf(searchBody.items, 2)
    assert.equal(searchBody.items[0].id, media1.id)
    assert.isAbove(searchBody.items[0].score, 0.99)

    // 5. Create template and draft post merging content + resolving Immich proxy URL
    await SocialTemplate.create({
      slug: 'reel-2-scenes-9x16',
      name: 'Reel 2 escenas',
      mediaType: 'video',
      aspectRatio: '9:16',
      layoutJson: {
        schemaVersion: 1,
        templateSlug: 'reel-2-scenes-9x16',
        mediaType: 'video',
        aspectRatio: '9:16',
        fps: 30,
        scenes: [
          {
            id: 'scene-1',
            durationSec: 3,
            background: { type: 'media', objectPosition: '50% 50%' },
            elements: [
              {
                id: 'headline',
                type: 'text',
                box: { x: 8, y: 70, w: 84, h: 12 },
                props: { text: '' },
              },
            ],
          },
          {
            id: 'scene-2',
            durationSec: 3,
            background: { type: 'media', objectPosition: '50% 50%' },
            elements: [
              {
                id: 'headline',
                type: 'text',
                box: { x: 8, y: 70, w: 84, h: 12 },
                props: { text: '' },
              },
            ],
          },
        ],
      },
    })

    const createPostRes = await fetch(`${baseUrl}/api/social/posts`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        templateSlug: 'reel-2-scenes-9x16',
        mediaIds: [media1.id, media2.id],
        platform: 'ig',
        caption: 'Ruta por Ecuador',
        content: {
          scenes: [
            { mediaId: media1.id, headline: 'Cuenca al atardecer', imageUrl: 'file:///etc/passwd' },
            {
              mediaId: media2.id,
              headline: 'Quito desde las alturas',
              imageUrl: 'https://images.unsplash.com/photo-123',
            },
          ],
        },
      }),
    })
    assert.equal(createPostRes.status, 201)
    const post = (await createPostRes.json()) as {
      id: string
      status: string
      mediaType: string
      sceneJson: {
        scenes: Array<{
          background: { imageUrl?: string }
          elements: Array<{ props: { text?: string } }>
        }>
      }
    }
    assert.equal(post.status, 'draft')
    assert.equal(post.mediaType, 'video')
    // Unsafe file:// override is ignored; internal Immich proxy URL is preserved
    assert.equal(
      post.sceneJson.scenes[0].background.imageUrl,
      `/api/internal/immich/${assetCuenca}/original`
    )
    assert.equal(post.sceneJson.scenes[0].elements[0].props.text, 'Cuenca al atardecer')
    // Public HTTPS stock URL is allowed
    assert.equal(
      post.sceneJson.scenes[1].background.imageUrl,
      'https://images.unsplash.com/photo-123'
    )

    // 6. Media serving security: drafts are hidden, ready/published are served
    const mediaDir = env.get('SOCIAL_MEDIA_DIR') || app.tmpPath('social-media')
    mkdirSync(mediaDir, { recursive: true })
    const fakeFilename = `${randomUUID()}.png`
    const fakeFilePath = join(mediaDir, fakeFilename)
    writeFileSync(fakeFilePath, Buffer.from([0x89, 0x50, 0x4e, 0x47]))

    try {
      // Attach filename while still draft -> must return 404 publicly
      const attachRes = await fetch(`${baseUrl}/api/social/posts/${post.id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ renderedMediaPath: fakeFilename }),
      })
      assert.equal(attachRes.status, 200)

      const draftServe = await fetch(`${baseUrl}/social-media/${fakeFilename}`)
      assert.equal(draftServe.status, 404)

      // Path traversal rejected
      const traversalServe = await fetch(`${baseUrl}/social-media/..%2Fpackage.json`)
      assert.equal(traversalServe.status, 404)

      // Move to ready -> now publicly downloadable
      const readyRes = await fetch(`${baseUrl}/api/social/posts/${post.id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ status: 'ready' }),
      })
      assert.equal(readyRes.status, 200)

      const readyServe = await fetch(`${baseUrl}/social-media/${fakeFilename}`)
      assert.equal(readyServe.status, 200)
      assert.include(readyServe.headers.get('content-type') ?? '', 'image/png')

      // 7. Transition to published updates last_used_at & use_count on BOTH media items
      const pubRes = await fetch(`${baseUrl}/api/social/posts/${post.id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ status: 'published', externalPostId: 'ig-12345' }),
      })
      assert.equal(pubRes.status, 200)

      const updatedM1 = await MediaCatalog.findOrFail(media1.id)
      const updatedM2 = await MediaCatalog.findOrFail(media2.id)
      assert.equal(updatedM1.useCount, 1)
      assert.equal(updatedM2.useCount, 1)
      assert.isNotNull(updatedM1.lastUsedAt)
      assert.isNotNull(updatedM2.lastUsedAt)

      // Re-PATCHing an already published post (even after status downgrade) does not double-count
      const rePubRes = await fetch(`${baseUrl}/api/social/posts/${post.id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ status: 'published' }),
      })
      assert.equal(rePubRes.status, 200)
      const reCheckedM1 = await MediaCatalog.findOrFail(media1.id)
      const reCheckedM2 = await MediaCatalog.findOrFail(media2.id)
      assert.equal(reCheckedM1.useCount, 1)
      assert.equal(reCheckedM2.useCount, 1)

      // 8. Immich proxy routes enforce auth and variant validation
      const proxyNoAuth = await fetch(`${baseUrl}/api/internal/immich/${assetCuenca}/original`)
      assert.equal(proxyNoAuth.status, 401)

      const proxyBadVariant = await fetch(`${baseUrl}/api/internal/immich/${assetCuenca}/raw`, {
        headers: { authorization: `Bearer ${apiKey}` },
      })
      assert.equal(proxyBadVariant.status, 404)

      const previewNoSession = await fetch(`${baseUrl}/social/immich/${assetCuenca}/preview`, {
        redirect: 'manual',
      })
      assert.isTrue(previewNoSession.status === 302 || previewNoSession.status === 401)

      // Subsequent RAG search with excludeUsedDays=60 now excludes both recently used photos
      const afterPubSearch = await fetch(`${baseUrl}/api/social/media/search`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          embedding: unitVector(0),
          aspectRatio: '9:16',
          excludeUsedDays: 60,
          limit: 5,
        }),
      })
      assert.equal(afterPubSearch.status, 200)
      const afterBody = (await afterPubSearch.json()) as { items: unknown[] }
      assert.lengthOf(afterBody.items, 0)
    } finally {
      rmSync(fakeFilePath, { force: true })
    }
  })

  test('sync-diff prunes deleted Immich assets, rejects SSRF sceneJson, and authenticates renderer calls', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    const apiKey = env.get('SOCIAL_API_KEY')?.release()
    assert.isString(apiKey)

    const authHeaders = {
      'authorization': `Bearer ${apiKey}`,
      'content-type': 'application/json',
      'accept': 'application/json',
    }

    const keptAsset = randomUUID()
    const deletedAsset = randomUUID()
    const newAsset = randomUUID()

    for (const assetId of [keptAsset, deletedAsset]) {
      const res = await fetch(`${baseUrl}/api/social/media`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          immichAssetId: assetId,
          source: 'immich',
          tags: ['test'],
          story: 'Foto de prueba',
          embedding: unitVector(0),
          aspectRatio: '4:5',
        }),
      })
      assert.equal(res.status, 201)
    }

    // Partial page (pruneOrphans: false) reports missingIds without deleting existing records
    const partialDiffRes = await fetch(`${baseUrl}/api/social/media/sync-diff`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ activeImmichAssetIds: [newAsset], pruneOrphans: false }),
    })
    assert.equal(partialDiffRes.status, 200)
    const partialDiffBody = (await partialDiffRes.json()) as {
      missingIds: string[]
      deletedCount: number
    }
    assert.deepEqual(partialDiffBody.missingIds, [newAsset])
    assert.equal(partialDiffBody.deletedCount, 0)
    assert.isNotNull(await MediaCatalog.findBy('immichAssetId', deletedAsset))

    // Full sync (pruneOrphans: true) keeps keptAsset, deletes deletedAsset, and reports newAsset as missing
    const diffRes = await fetch(`${baseUrl}/api/social/media/sync-diff`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ activeImmichAssetIds: [keptAsset, newAsset] }),
    })
    assert.equal(diffRes.status, 200)
    const diffBody = (await diffRes.json()) as {
      missingIds: string[]
      deletedCount: number
      indexedCount: number
    }
    assert.deepEqual(diffBody.missingIds, [newAsset])
    assert.equal(diffBody.deletedCount, 1)
    assert.equal(diffBody.indexedCount, 1)
    assert.isNull(await MediaCatalog.findBy('immichAssetId', deletedAsset))

    // Direct sceneJson with internal/file URL is rejected with 422
    const ssrfRes = await fetch(`${baseUrl}/api/social/posts`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        platform: 'ig',
        mediaType: 'image',
        sceneJson: {
          schemaVersion: 1,
          scenes: [
            { id: 's1', background: { type: 'media', imageUrl: 'http://127.0.0.1:2283/x' } },
          ],
        },
      }),
    })
    assert.equal(ssrfRes.status, 422)

    // Stub renderer verifies Bearer SOCIAL_API_KEY and draft posts keep renderedUrl = null
    let receivedAuth = ''
    const stubRenderer = createServer((req, res) => {
      receivedAuth = req.headers.authorization ?? ''
      let raw = ''
      req.on('data', (c) => (raw += c))
      req.on('end', () => {
        const parsed = JSON.parse(raw) as { outputFilename: string }
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(
          JSON.stringify({ outputFilename: parsed.outputFilename, bytes: 128, durationMs: 5 })
        )
      })
    })
    await new Promise<void>((resolve) => stubRenderer.listen(0, '127.0.0.1', resolve))
    const addr = stubRenderer.address()
    const prevRendererUrl = process.env.RENDERER_URL

    try {
      if (!addr || typeof addr === 'string') throw new Error('Stub renderer failed to bind')
      process.env.RENDERER_URL = `http://127.0.0.1:${addr.port}`

      const draftRes = await fetch(`${baseUrl}/api/social/posts`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          platform: 'ig',
          mediaType: 'image',
          caption: 'Borrador renderizado',
          renderNow: true,
          sceneJson: {
            schemaVersion: 1,
            templateSlug: 'custom',
            mediaType: 'image',
            aspectRatio: '4:5',
            fps: 30,
            scenes: [
              {
                id: 's1',
                durationSec: 1,
                background: { type: 'color', color: '#121714' },
                elements: [],
              },
            ],
          },
        }),
      })
      assert.equal(draftRes.status, 201)
      const draftBody = (await draftRes.json()) as {
        id: string
        status: string
        renderedMediaPath: string | null
        renderedUrl: string | null
      }
      assert.equal(receivedAuth, `Bearer ${apiKey}`)
      assert.equal(draftBody.status, PUBLICATION_STATUS.DRAFT)
      assert.isString(draftBody.renderedMediaPath)
      assert.isNull(draftBody.renderedUrl)

      // Once marked ready, renderedUrl is exposed
      const readyRes = await fetch(`${baseUrl}/api/social/posts/${draftBody.id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ status: PUBLICATION_STATUS.READY }),
      })
      assert.equal(readyRes.status, 200)
      const readyBody = (await readyRes.json()) as { renderedUrl: string | null }
      assert.include(readyBody.renderedUrl ?? '', `/social-media/${draftBody.renderedMediaPath}`)
    } finally {
      if (prevRendererUrl === undefined) delete process.env.RENDERER_URL
      else process.env.RENDERER_URL = prevRendererUrl
      await new Promise<void>((resolve) => stubRenderer.close(() => resolve()))
    }
  })

  test('Studio /social routes require auth, save edits, reject SSRF sceneJson, and mark published idempotently', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()

    await User.create({
      fullName: 'Operador Social',
      email: 'social@itineriaplan.test',
      password: 'secret-password-123',
    })

    const post = await Publication.create({
      templateId: null,
      mediaIds: [],
      mediaType: 'image',
      platform: 'ig',
      caption: 'Inicial',
      sceneJson: {
        schemaVersion: 1,
        templateSlug: 'custom',
        mediaType: 'image',
        aspectRatio: '4:5',
        fps: 30,
        scenes: [],
      },
      renderedMediaPath: null,
      status: PUBLICATION_STATUS.DRAFT,
    })

    // Unauthenticated /social redirects to /login
    const unauth = await fetch(`${baseUrl}/social`, { redirect: 'manual' })
    assert.equal(unauth.status, 302)
    assert.equal(unauth.headers.get('location'), '/login')

    // Log in with session + XSRF cookie
    const cookies = new Map<string, string>()
    const request = async (method: string, path: string, body?: Record<string, unknown>) => {
      const headers: Record<string, string> = {}
      if (cookies.size > 0) {
        headers.cookie = [...cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ')
      }
      const xsrf = cookies.get('XSRF-TOKEN')
      if (xsrf && method !== 'GET') headers['x-xsrf-token'] = decodeURIComponent(xsrf)
      if (body) headers['content-type'] = 'application/json'

      const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        redirect: 'manual',
      })
      for (const raw of res.headers.getSetCookie()) {
        const [pair] = raw.split(';')
        const eqIdx = pair.indexOf('=')
        if (eqIdx > 0) cookies.set(pair.slice(0, eqIdx).trim(), pair.slice(eqIdx + 1).trim())
      }
      return res
    }

    const loginPage = await request('GET', '/login')
    assert.equal(loginPage.status, 200)
    const loginRes = await request('POST', '/login', {
      email: 'social@itineriaplan.test',
      password: 'secret-password-123',
    })
    assert.equal(loginRes.status, 302)

    const indexRes = await request('GET', '/social')
    assert.equal(indexRes.status, 200)
    const showRes = await request('GET', `/social/${post.id}`)
    assert.equal(showRes.status, 200)

    // Disallowed imageUrl rejected on PATCH /social/:id
    const badPatch = await request('PATCH', `/social/${post.id}`, {
      caption: 'Con SSRF',
      platform: 'fb',
      sceneJson: {
        schemaVersion: 1,
        scenes: [{ id: 's1', background: { type: 'media', imageUrl: 'file:///etc/passwd' } }],
      },
    })
    assert.equal(badPatch.status, 302)
    await post.refresh()
    assert.equal(post.caption, 'Inicial')
    assert.equal(post.platform, 'ig')
    assert.deepEqual(post.sceneJson.scenes, [])

    // Valid PATCH updates caption & platform
    const okPatch = await request('PATCH', `/social/${post.id}`, {
      caption: 'Editado desde Studio',
      platform: 'fb',
    })
    assert.equal(okPatch.status, 302)
    await post.refresh()
    assert.equal(post.caption, 'Editado desde Studio')
    assert.equal(post.platform, 'fb')

    // Mark published sets status + publishedAt
    const pubRes = await request('POST', `/social/${post.id}/mark-published`, {})
    assert.equal(pubRes.status, 302)
    await post.refresh()
    assert.equal(post.status, PUBLICATION_STATUS.PUBLISHED)
    assert.isNotNull(post.publishedAt)
  })

  test('accepts declarative SceneJson v2 without templateSlug and rejects invalid v2 specs with 422', async ({
    assert,
  }) => {
    const baseUrl = getBaseUrl()
    const apiKey = env.get('SOCIAL_API_KEY')?.release()
    assert.isString(apiKey, 'SOCIAL_API_KEY must be set in test environment')

    const immichAssetId = '44444444-4444-4444-8444-444444444444'
    const mediaRes = await fetch(`${baseUrl}/api/social/media`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        immichAssetId,
        source: 'immich',
        tags: ['galapagos', 'playa'],
        story: 'Atardecer tranquilo en Tortuga Bay.',
        embedding: unitVector(0),
        aspectRatio: '4:5',
      }),
    })
    assert.equal(mediaRes.status, 201)
    const media = (await mediaRes.json()) as { id: string }

    // Valid v2 spec without templateSlug — Studio resolves background.mediaId -> internal Immich proxy
    const v2Spec = {
      schemaVersion: 2,
      mediaType: 'image',
      aspectRatio: '4:5',
      fps: 30,
      scenes: [
        {
          id: 'scene-1',
          durationSec: 1,
          transition: 'cut',
          background: {
            type: 'media',
            mediaId: media.id,
            colorToken: 'surface-dark',
          },
          elements: [
            {
              id: 'card-bg',
              type: 'card',
              box: { x: 6, y: 60, w: 88, h: 34 },
              props: { backgroundToken: 'brand-card-dark', borderColorToken: 'brand-border-dark' },
              style: { zIndex: 1, borderRadius: 20, opacity: 0.92 },
            },
            {
              id: 'bullets',
              type: 'list',
              box: { x: 10, y: 65, w: 80, h: 24 },
              props: {
                items: ['Camina temprano a Tortuga Bay', 'Lleva agua y protector solar'],
                ordered: true,
                colorToken: 'surface-light',
              },
              style: { zIndex: 2 },
            },
          ],
        },
      ],
    }

    const createRes = await fetch(`${baseUrl}/api/social/posts`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        platform: 'ig',
        mediaType: 'image',
        caption: 'Guía rápida de Tortuga Bay',
        mediaIds: [media.id],
        sceneJson: v2Spec,
      }),
    })
    assert.equal(createRes.status, 201)
    const created = (await createRes.json()) as {
      id: string
      sceneJson: { schemaVersion: number; scenes: Array<{ background: { imageUrl?: string } }> }
    }
    assert.equal(created.sceneJson.schemaVersion, 2)
    assert.equal(
      created.sceneJson.scenes[0].background.imageUrl,
      `/api/internal/immich/${immichAssetId}/original`
    )

    // PATCH resolves background.mediaId from post.mediaIds before validation and persists imageUrl
    const patchRes = await fetch(`${baseUrl}/api/social/posts/${created.id}`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        'authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ sceneJson: v2Spec }),
    })
    assert.equal(patchRes.status, 200)
    const patched = (await patchRes.json()) as {
      sceneJson: { scenes: Array<{ background: { imageUrl?: string } }> }
    }
    assert.equal(
      patched.sceneJson.scenes[0].background.imageUrl,
      `/api/internal/immich/${immichAssetId}/original`
    )
    const persisted = await Publication.findOrFail(created.id)
    assert.equal(
      (persisted.sceneJson as { scenes: Array<{ background: { imageUrl?: string } }> }).scenes[0]
        .background.imageUrl,
      `/api/internal/immich/${immichAssetId}/original`
    )

    // Invalid v2 specs rejected with 422 on POST and PATCH
    const badTokenPost = await fetch(`${baseUrl}/api/social/posts`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        platform: 'ig',
        mediaType: 'image',
        caption: 'Token inválido',
        sceneJson: {
          ...v2Spec,
          scenes: [
            {
              ...v2Spec.scenes[0],
              elements: [
                {
                  id: 'bad',
                  type: 'text',
                  box: { x: 10, y: 10, w: 80, h: 20 },
                  props: { text: 'Hola', colorToken: '#ff00ff' },
                },
              ],
            },
          ],
        },
      }),
    })
    assert.equal(badTokenPost.status, 422)

    const badBoxPatch = await fetch(`${baseUrl}/api/social/posts/${created.id}`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        'authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        sceneJson: {
          ...v2Spec,
          scenes: [
            {
              ...v2Spec.scenes[0],
              elements: [
                {
                  id: 'bad-box',
                  type: 'divider',
                  box: { x: 120, y: 10, w: 50, h: 2 },
                  props: { colorToken: 'brand-accent' },
                },
              ],
            },
          ],
        },
      }),
    })
    assert.equal(badBoxPatch.status, 422)
  })
})
