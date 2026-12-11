import { compose } from '@adonisjs/core/helpers'
import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { ExtractedLodgingPriceItemSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import ExtractedLodging from '#models/extracted_lodging'
import type { PriceItemKind } from '#types/lodging'

export default class ExtractedLodgingPriceItem extends compose(
  ExtractedLodgingPriceItemSchema,
  HasUuid()
) {
  @column()
  declare kind: PriceItemKind

  @column({
    consume: (value: string | number) => Number(value),
  })
  declare amount: number

  @column({
    consume: (value: string) => value.trim(),
  })
  declare currency: string

  @belongsTo(() => ExtractedLodging)
  declare extractedLodging: BelongsTo<typeof ExtractedLodging>
}
