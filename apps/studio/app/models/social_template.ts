import { compose } from '@adonisjs/core/helpers'
import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { SocialTemplateSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import type { MediaType, TemplateCreator, TemplateStatus } from '#types/social'

export default class SocialTemplate extends compose(SocialTemplateSchema, HasUuid()) {
  @column()
  declare mediaType: MediaType

  @column()
  declare createdBy: TemplateCreator

  @column()
  declare status: TemplateStatus

  @column({
    prepare: (value: string[] | null) => JSON.stringify(value ?? []),
  })
  declare tags: string[]

  @column({
    prepare: (value: string[] | null) => JSON.stringify(value ?? []),
  })
  declare slots: string[]

  @column({
    prepare: (value: Record<string, unknown> | null) => JSON.stringify(value ?? {}),
  })
  declare layoutJson: Record<string, unknown>

  @belongsTo(() => SocialTemplate, { foreignKey: 'parentTemplateId' })
  declare parentTemplate: BelongsTo<typeof SocialTemplate>
}
