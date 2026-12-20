import { timingSafeEqual } from 'node:crypto'
import env from '#start/env'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length === 0 || bufA.length !== bufB.length) {
    return false
  }
  return timingSafeEqual(bufA, bufB)
}

export default class ExtensionAuthMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const authHeader = ctx.request.header('authorization') ?? ''
    if (!authHeader.startsWith('Bearer ')) {
      return ctx.response.unauthorized({ error: 'Unauthorized' })
    }

    const token = authHeader.slice('Bearer '.length).trim()
    const expected = env.get('EXTENSION_API_KEY').release()

    if (!safeEqual(token, expected)) {
      return ctx.response.unauthorized({ error: 'Unauthorized' })
    }

    return next()
  }
}
