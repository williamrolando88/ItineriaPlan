import { compose } from '@adonisjs/core/helpers'
import { belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { CaptureRawPageSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import Capture from '#models/capture'

export default class CaptureRawPage extends compose(CaptureRawPageSchema, HasUuid()) {
  @belongsTo(() => Capture)
  declare capture: BelongsTo<typeof Capture>
}
