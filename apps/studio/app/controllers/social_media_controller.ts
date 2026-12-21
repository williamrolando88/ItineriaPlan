import { Readable } from 'node:stream'
import type { ReadableStream as WebReadableStream } from 'node:stream/web'
import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import { formatPgVector } from '#types/social'
import {
  searchMediaValidator,
  syncDiffMediaValidator,
  upsertMediaValidator,
} from '#validators/social'

interface MediaRow {
  id: string
  immich_asset_id: string | null
  source: string
  tags: string[]
  story: string
  aspect_ratio: string
  location: string | null
  taken_at: Date | null
  attribution: string | null
  last_used_at: Date | null
  use_count: number
}

function serializeMediaRow(row: MediaRow) {
  return {
    id: row.id,
    immichAssetId: row.immich_asset_id,
    source: row.source,
    tags: row.tags,
    story: row.story,
    aspectRatio: row.aspect_ratio,
    location: row.location,
    takenAt: row.taken_at ? DateTime.fromJSDate(row.taken_at).toISO() : null,
    attribution: row.attribution,
    lastUsedAt: row.last_used_at ? DateTime.fromJSDate(row.last_used_at).toISO() : null,
    useCount: row.use_count,
  }
}

export default class SocialMediaController {
  async upsert({ request, response }: HttpContext) {
    const payload = await request.validateUsing(upsertMediaValidator)
    const vectorLiteral = formatPgVector(payload.embedding)
    const takenAt = payload.takenAt ? DateTime.fromISO(payload.takenAt) : null
    if (takenAt && !takenAt.isValid) {
      return response.unprocessableEntity({ error: 'Invalid takenAt ISO timestamp' })
    }

    const now = DateTime.utc().toSQL()
    const result = await db.rawQuery<{ rows: Array<MediaRow & { inserted: boolean }> }>(
      `
      INSERT INTO media_catalog (
        id, immich_asset_id, source, tags, story, embedding,
        aspect_ratio, location, taken_at, attribution, use_count, created_at, updated_at
      )
      VALUES (gen_random_uuid(), ?, ?, ?::jsonb, ?, ?::vector, ?, ?, ?, ?, 0, ?, ?)
      ON CONFLICT (immich_asset_id) DO UPDATE SET
        source = EXCLUDED.source,
        tags = EXCLUDED.tags,
        story = EXCLUDED.story,
        embedding = EXCLUDED.embedding,
        aspect_ratio = EXCLUDED.aspect_ratio,
        location = EXCLUDED.location,
        taken_at = EXCLUDED.taken_at,
        attribution = EXCLUDED.attribution,
        updated_at = EXCLUDED.updated_at
      RETURNING
        id, immich_asset_id, source, tags, story, aspect_ratio,
        location, taken_at, attribution, last_used_at, use_count,
        (xmax = 0) AS inserted
      `,
      [
        payload.immichAssetId ?? null,
        payload.source,
        JSON.stringify(payload.tags),
        payload.story,
        vectorLiteral,
        payload.aspectRatio,
        payload.location ?? null,
        takenAt?.toSQL() ?? null,
        payload.attribution ?? null,
        now,
        now,
      ]
    )

    const row = result.rows[0]
    return row.inserted
      ? response.created(serializeMediaRow(row))
      : response.ok(serializeMediaRow(row))
  }

  async search({ request, response }: HttpContext) {
    const payload = await request.validateUsing(searchMediaValidator)
    const vectorLiteral = formatPgVector(payload.embedding)
    const limit = payload.limit ?? 8
    const excludeUsedDays = payload.excludeUsedDays ?? 60

    const conditions: string[] = []
    const bindings: unknown[] = [vectorLiteral]

    if (payload.aspectRatio) {
      conditions.push('aspect_ratio = ?')
      bindings.push(payload.aspectRatio)
    }

    if (payload.source) {
      conditions.push('source = ?')
      bindings.push(payload.source)
    }

    if (excludeUsedDays > 0) {
      conditions.push("(last_used_at IS NULL OR last_used_at < NOW() - (? * INTERVAL '1 day'))")
      bindings.push(excludeUsedDays)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    bindings.push(vectorLiteral, limit)

    const result = await db.rawQuery<{ rows: Array<MediaRow & { score: number }> }>(
      `
      SELECT
        id,
        immich_asset_id,
        source,
        tags,
        story,
        aspect_ratio,
        location,
        taken_at,
        attribution,
        last_used_at,
        use_count,
        (1 - (embedding <=> ?::vector))::double precision AS score
      FROM media_catalog
      ${whereClause}
      ORDER BY embedding <=> ?::vector ASC
      LIMIT ?
      `,
      bindings
    )

    return response.ok({
      items: result.rows.map((row) => ({
        ...serializeMediaRow(row),
        score: Number(row.score),
      })),
    })
  }

  /**
   * Reconciles active Immich asset IDs against media_catalog:
   * deletes orphaned records removed/deduplicated in Immich and returns only IDs not yet indexed.
   */
  async syncDiff({ request, response }: HttpContext) {
    const { activeImmichAssetIds, pruneOrphans = true } =
      await request.validateUsing(syncDiffMediaValidator)
    const activeSet = new Set(activeImmichAssetIds)

    const existingRows = await db
      .from('media_catalog')
      .select('immich_asset_id')
      .where('source', 'immich')
      .whereNotNull('immich_asset_id')

    const existingIds = existingRows.map((r) => String(r.immich_asset_id))
    const existingSet = new Set(existingIds)

    const orphanIds = pruneOrphans ? existingIds.filter((id) => !activeSet.has(id)) : []
    let deletedCount = 0
    if (orphanIds.length > 0) {
      const deleted = await db
        .from('media_catalog')
        .where('source', 'immich')
        .whereIn('immich_asset_id', orphanIds)
        .delete()
      deletedCount = Number(deleted)
    }

    const missingIds = [...activeSet].filter((id) => !existingSet.has(id))

    return response.ok({
      missingIds,
      deletedCount,
      indexedCount: existingIds.length - orphanIds.length,
    })
  }

  async proxyImmich({ params, response }: HttpContext) {
    const immichUrl = env.get('IMMICH_URL')?.replace(/\/+$/, '')
    const immichKey = env.get('IMMICH_API_KEY')?.release()
    if (!immichUrl || !immichKey) {
      return response.serviceUnavailable({ error: 'Immich proxy is not configured' })
    }

    const variant = params.variant === 'original' ? 'original' : 'thumbnail'
    const upstream = await fetch(`${immichUrl}/api/assets/${params.assetId}/${variant}`, {
      headers: { 'x-api-key': immichKey },
      signal: AbortSignal.timeout(15_000),
    })

    if (!upstream.ok || !upstream.body) {
      return response.status(upstream.ok ? 502 : upstream.status).send({
        error: 'Failed to fetch Immich asset',
      })
    }

    const contentType = upstream.headers.get('content-type') ?? 'application/octet-stream'
    response.header('content-type', contentType)
    response.header('cache-control', 'private, max-age=3600')
    return response.stream(Readable.fromWeb(upstream.body as WebReadableStream))
  }
}
