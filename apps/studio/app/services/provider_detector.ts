import type { PlatformType } from '#types/lodging'

export function detectProvider(url: string): PlatformType {
  let host: string
  try {
    host = new URL(url).hostname.toLowerCase()
  } catch {
    return 'OTHER'
  }

  if (/(^|\.)airbnb\.[a-z.]+$/.test(host)) {
    return 'AIRBNB'
  }
  if (host === 'booking.com' || host.endsWith('.booking.com')) {
    return 'BOOKING'
  }
  if (/(^|\.)expedia(taap)?\.[a-z.]+$/.test(host)) {
    return 'EXPEDIA_TAAP'
  }
  if (host.includes('azabache')) {
    return 'AZABACHE'
  }

  return 'OTHER'
}
