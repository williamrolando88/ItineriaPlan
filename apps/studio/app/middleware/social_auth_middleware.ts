import env from '#start/env'
import { safeEqual } from '#middleware/extension_auth_middleware'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class SocialAuthMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const expected = env.get('SOCIAL_API_KEY')?.release() ?? ''
    if (!expected) {
      return ctx.response.serviceUnavailable({ error: 'SOCIAL_API_KEY is not configured' })
    }

    const authHeader = ctx.request.header('authorization') ?? ''
    if (!authHeader.startsWith('Bearer ')) {
      return ctx.response.unauthorized({ error: 'Unauthorized' })
    }

    const token = authHeader.slice('Bearer '.length).trim()
    if (!safeEqual(token, expected)) {
      return ctx.response.unauthorized({ error: 'Unauthorized' })
    }

    return next()
  }
}
