import { compose } from '@adonisjs/core/helpers'
import { column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import { PageCaptureSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import PageCapturePage from '#models/page_capture_page'
import type { PlatformType } from '#types/lodging'

export const CAPTURE_TYPES = ['LODGING', 'OTHER'] as const
export type CaptureType = (typeof CAPTURE_TYPES)[number]

export const CAPTURE_STATUSES = ['captured', 'processed', 'failed'] as const
export type CaptureStatus = (typeof CAPTURE_STATUSES)[number]

export default class PageCapture extends compose(PageCaptureSchema, HasUuid()) {
  @column()
  declare captureType: CaptureType

  @column()
  declare provider: PlatformType

  @column()
  declare status: CaptureStatus

  @hasMany(() => PageCapturePage)
  declare pages: HasMany<typeof PageCapturePage>
}
