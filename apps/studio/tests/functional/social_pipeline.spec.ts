import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import server from '@adonisjs/core/services/server'
import testUtils from '@adonisjs/core/services/test_utils'
import env from '#start/env'
import MediaCatalog from '#models/media_catalog'
import SocialTemplate from '#models/social_template'
import { EMBEDDING_DIMENSIONS } from '#types/social'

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
})
