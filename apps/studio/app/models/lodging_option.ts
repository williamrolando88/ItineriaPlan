import { compose } from '@adonisjs/core/helpers'
import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { LodgingOptionSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import Stage from '#models/stage'
import type { PlatformType, RefundablePolicy } from '#types/lodging'

function parseDecimal(value: string | number): number {
  return typeof value === 'number' ? value : Number(value)
}

function parseNullableDecimal(value: string | number | null): number | null {
  return value === null ? null : parseDecimal(value)
}

export default class LodgingOption extends compose(LodgingOptionSchema, HasUuid()) {
  @column()
  declare platform: PlatformType

  @column()
  declare refundable: RefundablePolicy

  @column({
    prepare: (value: string[]) => JSON.stringify(value),
  })
  declare images: string[]

  @column({ consume: parseNullableDecimal })
  declare rating: number | null

  @column({ consume: parseDecimal })
  declare totalAmount: number

  @column({ consume: parseNullableDecimal })
  declare localTaxAmount: number | null

  @belongsTo(() => Stage)
  declare stage: BelongsTo<typeof Stage>
}
