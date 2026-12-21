import { DateTime } from 'luxon'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type Publication from '#models/publication'

export async function incrementUsageCounters(
  trx: TransactionClientContract,
  post: Pick<Publication, 'mediaIds' | 'templateId'>,
  publishedAt: DateTime | null
): Promise<void> {
  if (!publishedAt) {
    return
  }
  const nowSql = DateTime.utc().toSQL()
  const publishedAtSql = publishedAt.toSQL()

  if (post.mediaIds.length > 0) {
    await trx
      .from('media_catalog')
      .whereIn('id', post.mediaIds)
      .update({
        last_used_at: publishedAtSql,
        use_count: trx.raw('use_count + 1'),
        updated_at: nowSql,
      })
  }

  if (post.templateId) {
    await trx
      .from('social_templates')
      .where('id', post.templateId)
      .update({
        last_used_at: publishedAtSql,
        use_count: trx.raw('use_count + 1'),
        updated_at: nowSql,
      })
  }
}
