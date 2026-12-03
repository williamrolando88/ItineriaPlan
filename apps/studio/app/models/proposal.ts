import { compose } from '@adonisjs/core/helpers'
import { belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { ProposalSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import Project from '#models/project'
import Stage from '#models/stage'

export default class Proposal extends compose(ProposalSchema, HasUuid()) {
  // node-pg serializes JS arrays as PG ARRAY literals unless stringified for jsonb
  @column({
    prepare: (value: string[] | null) => (value ? JSON.stringify(value) : null),
  })
  declare notes: string[] | null

  @belongsTo(() => Project)
  declare project: BelongsTo<typeof Project>

  @hasMany(() => Stage)
  declare stages: HasMany<typeof Stage>
}
