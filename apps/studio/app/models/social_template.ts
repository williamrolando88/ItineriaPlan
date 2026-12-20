import { compose } from '@adonisjs/core/helpers'
import { column } from '@adonisjs/lucid/orm'
import { SocialTemplateSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import type { MediaType } from '#types/social'

export default class SocialTemplate extends compose(SocialTemplateSchema, HasUuid()) {
  @column()
  declare mediaType: MediaType

  @column({
    prepare: (value: Record<string, unknown> | null) => JSON.stringify(value ?? {}),
  })
  declare layoutJson: Record<string, unknown>
}
