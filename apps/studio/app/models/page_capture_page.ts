import { compose } from '@adonisjs/core/helpers'
import { belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { PageCapturePageSchema } from '#database/schema'
import { HasUuid } from '#models/concerns/has_uuid'
import PageCapture from '#models/page_capture'

export default class PageCapturePage extends compose(PageCapturePageSchema, HasUuid()) {
  @belongsTo(() => PageCapture)
  declare capture: BelongsTo<typeof PageCapture>
}
