import { compose } from '@adonisjs/core/helpers'
import { belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { ProjectSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import Proposal from '#models/proposal'
import Traveler from '#models/traveler'
import type { ProjectStatus } from '#types/lodging'

export default class Project extends compose(ProjectSchema, HasUuid()) {
  @column()
  declare status: ProjectStatus

  @hasMany(() => Traveler)
  declare travelers: HasMany<typeof Traveler>

  @hasMany(() => Proposal)
  declare proposals: HasMany<typeof Proposal>

  @belongsTo(() => Proposal, { foreignKey: 'activeProposalId' })
  declare activeProposal: BelongsTo<typeof Proposal>
}
