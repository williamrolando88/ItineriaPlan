import { compose } from '@adonisjs/core/helpers'
import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { PublicationSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import SocialTemplate from '#models/social_template'
import type { MediaType, PublicationStatus, SocialPlatform } from '#types/social'

export default class Publication extends compose(PublicationSchema, HasUuid()) {
  @column()
  declare mediaType: MediaType

  @column()
  declare platform: SocialPlatform

  @column()
  declare status: PublicationStatus

  @column({
    prepare: (value: string[] | null) => JSON.stringify(value ?? []),
  })
  declare mediaIds: string[]

  @column({
    prepare: (value: Record<string, unknown> | null) => JSON.stringify(value ?? {}),
  })
  declare sceneJson: Record<string, unknown>

  @belongsTo(() => SocialTemplate, { foreignKey: 'templateId' })
  declare template: BelongsTo<typeof SocialTemplate>
}
