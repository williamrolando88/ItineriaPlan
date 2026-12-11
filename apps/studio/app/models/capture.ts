import { compose } from '@adonisjs/core/helpers'
import { column, hasMany, hasOne } from '@adonisjs/lucid/orm'
import type { HasMany, HasOne } from '@adonisjs/lucid/types/relations'
import { CaptureSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import CaptureRawPage from '#models/capture_raw_page'
import ExtractedLodging from '#models/extracted_lodging'
import type { PlatformType } from '#types/lodging'

export const CAPTURE_TYPES = ['LODGING', 'OTHER'] as const
export type CaptureType = (typeof CAPTURE_TYPES)[number]

export const CAPTURE_STATUSES = ['captured', 'processed', 'failed'] as const
export type CaptureStatus = (typeof CAPTURE_STATUSES)[number]

export default class Capture extends compose(CaptureSchema, HasUuid()) {
  @column()
  declare captureType: CaptureType

  @column()
  declare provider: PlatformType

  @column()
  declare status: CaptureStatus

  @hasMany(() => CaptureRawPage)
  declare rawPages: HasMany<typeof CaptureRawPage>

  @hasOne(() => ExtractedLodging)
  declare extractedLodging: HasOne<typeof ExtractedLodging>
}
