import { compose } from '@adonisjs/core/helpers'
import { column } from '@adonisjs/lucid/orm'
import { PageCaptureSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import type { PlatformType } from '#types/lodging'

export const CAPTURE_STATUSES = ['captured', 'processed', 'failed'] as const
export type CaptureStatus = (typeof CAPTURE_STATUSES)[number]

export default class PageCapture extends compose(PageCaptureSchema, HasUuid()) {
  @column()
  declare provider: PlatformType

  @column()
  declare status: CaptureStatus
}
