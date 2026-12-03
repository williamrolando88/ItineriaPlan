import { compose } from '@adonisjs/core/helpers'
import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { TravelerSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import Project from '#models/project'
import type { DocumentType } from '#types/lodging'

export default class Traveler extends compose(TravelerSchema, HasUuid()) {
  @column()
  declare documentType: DocumentType

  @belongsTo(() => Project)
  declare project: BelongsTo<typeof Project>
}
