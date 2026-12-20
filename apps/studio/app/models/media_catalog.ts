import { compose } from '@adonisjs/core/helpers'
import { column } from '@adonisjs/lucid/orm'
import { MediaCatalogSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import type { MediaSource } from '#types/social'

export default class MediaCatalog extends compose(MediaCatalogSchema, HasUuid()) {
  static table = 'media_catalog'

  @column()
  declare source: MediaSource

  @column({
    prepare: (value: string[] | null) => JSON.stringify(value ?? []),
  })
  declare tags: string[]
}
