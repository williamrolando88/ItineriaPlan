import { compose } from '@adonisjs/core/helpers'
import { belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { StageSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import Proposal from '#models/proposal'
import LodgingOption from '#models/lodging_option'

export default class Stage extends compose(StageSchema, HasUuid()) {
  @belongsTo(() => Proposal)
  declare proposal: BelongsTo<typeof Proposal>

  @hasMany(() => LodgingOption)
  declare lodgingOptions: HasMany<typeof LodgingOption>
}
