import vine from '@vinejs/vine'
import { CAPTURE_TYPES } from '#models/page_capture'

const capturedPageSchema = vine.object({
  url: vine
    .string()
    .trim()
    .url({ protocols: ['http', 'https'], require_protocol: true })
    .maxLength(2048),
  pageTitle: vine.string().trim().maxLength(300).nullable().optional(),
  html: vine.string().minLength(1),
  capturedAt: vine.string().trim().nullable().optional(),
})

export const createPageCaptureValidator = vine.create({
  captureType: vine.enum(CAPTURE_TYPES).optional(),
  pages: vine.array(capturedPageSchema).minLength(1).maxLength(10),
})
