import { compose } from '@adonisjs/core/helpers'
import { belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { ExtractedLodgingSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import Capture from '#models/capture'
import ExtractedLodgingPriceItem from '#models/extracted_lodging_price_item'
import type { PlatformType, RefundablePolicy } from '#types/lodging'

export default class ExtractedLodging extends compose(ExtractedLodgingSchema, HasUuid()) {
  @column()
  declare provider: PlatformType

  @column()
  declare refundable: RefundablePolicy

  @column({
    consume: (value: string | number | null) => (value === null ? null : Number(value)),
  })
  declare rating: number | null

  @column({
    prepare: (value: string[] | null) => JSON.stringify(value ?? []),
  })
  declare images: string[]

  @belongsTo(() => Capture)
  declare capture: BelongsTo<typeof Capture>

  @hasMany(() => ExtractedLodgingPriceItem)
  declare priceItems: HasMany<typeof ExtractedLodgingPriceItem>
}
