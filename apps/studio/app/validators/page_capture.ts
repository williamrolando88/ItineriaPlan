import vine from '@vinejs/vine'

export const createPageCaptureValidator = vine.create({
  url: vine
    .string()
    .trim()
    .url({ protocols: ['http', 'https'], require_protocol: true })
    .maxLength(2048),
  pageTitle: vine.string().trim().maxLength(300).nullable().optional(),
  html: vine.string().minLength(1),
  capturedAt: vine.string().trim().nullable().optional(),
})
