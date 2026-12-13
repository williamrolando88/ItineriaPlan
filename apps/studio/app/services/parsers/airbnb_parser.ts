import type { RefundablePolicy } from '#types/lodging'
import {
  dedupeImages,
  detectCurrency,
  diffDaysIso,
  extractTextLines,
  formatStayRateLabel,
  loadHtml,
  normalizeRatingTo10,
  parseMoney,
  parseNonNegativeInt,
  parsePositiveInt,
  parseSpanishDate,
  safeUrlParams,
} from './helpers.js'
import type { ParsedLodging, ParsedPriceItem, RawPageInput } from './types.js'

function parseCancellation(lines: string[]): {
  refundable: RefundablePolicy
  summary: string | null
} {
  const joined = lines.join('\n')
  const freeIdx = lines.findIndex((l) => /cancelaci[oó]n gratuita|free cancellation/i.test(l))
  if (freeIdx >= 0) {
    const detail = lines[freeIdx + 1]
    const summary =
      detail && /reembolso|refund|cancel/i.test(detail)
        ? `${lines[freeIdx]}. ${detail}`
        : lines[freeIdx]
    return { refundable: 'YES', summary }
  }

  const partialLine = lines.find((l) => /reembolso parcial|partial refund/i.test(l))
  if (partialLine) {
    return { refundable: 'PARTIAL', summary: partialLine }
  }

  const nonRefLine = lines.find((l) => /no reembolsable|non-?refundable/i.test(l))
  if (nonRefLine) {
    return { refundable: 'NO', summary: nonRefLine }
  }

  if (/reembolso total|full refund/i.test(joined)) {
    return { refundable: 'YES', summary: null }
  }

  return { refundable: 'UNKNOWN', summary: null }
}

function parseRoomSummary(ogTitle: string): string | null {
  if (!ogTitle) return null
  const parts = ogTitle
    .split('·')
    .map((p) => p.trim())
    .filter(Boolean)
  // Typical Airbnb og:title: "Condo · Ambato · ★4.95 · 3 habitaciones · 4 camas · 2 baños"
  const filtered = parts.filter((part, index) => {
    if (index === 1 && !/\d|★/.test(part)) return false // drop city segment
    if (part.startsWith('★')) return false // drop star rating segment
    return true
  })
  return filtered.length > 0 ? filtered.join(' · ') : null
}

function parseCheckoutPrices(
  lines: string[],
  defaultCurrency: string,
  nights: number | null
): {
  priceItems: ParsedPriceItem[]
  taxesIncluded: boolean | null
} {
  const priceItems: ParsedPriceItem[] = []
  let taxesIncluded: boolean | null = null

  const priceStart = lines.findIndex((l) => /informaci[oó]n del precio|price details/i.test(l))
  const section = priceStart >= 0 ? lines.slice(priceStart) : lines

  for (let i = 0; i < section.length; i++) {
    const line = section[i]
    const next = section[i + 1] ?? ''

    // Base nights line: "3 noches x $368.47 USD" followed by "$1,105.42 USD"
    if (/^\d+\s+(?:noches?|nights?)\s*x\s*/i.test(line)) {
      const amount = parseMoney(next)
      if (amount !== null) {
        const currency = detectCurrency(next, defaultCurrency)
        priceItems.push({
          kind: 'ONLINE_BASE',
          amount,
          currency,
          label: formatStayRateLabel(nights, amount, currency),
          dueDate: null,
        })
      }
      continue
    }

    // Online taxes line: "Impuestos" / "Taxes" followed by "$130.26 USD"
    if (/^(?:impuestos|taxes)$/i.test(line)) {
      const amount = parseMoney(next)
      if (amount !== null) {
        priceItems.push({
          kind: 'ONLINE_TAX',
          amount,
          currency: detectCurrency(next, defaultCurrency),
          label: 'Impuestos y tasas',
          dueDate: null,
        })
        taxesIncluded = true
      }
      continue
    }

    // Installment: "Por pagar hoy" / "Due today"
    if (/^(?:por pagar hoy|due today|due now)$/i.test(line)) {
      const amount = parseMoney(next)
      if (amount !== null) {
        priceItems.push({
          kind: 'INSTALLMENT',
          amount,
          currency: detectCurrency(next, defaultCurrency),
          label: 'Por pagar hoy',
          dueDate: null,
        })
      }
      continue
    }

    // Installment: "Cargado el 16 de ene de 2027" / "Due ..."
    if (/^(?:cargado el|due on)\s+/i.test(line)) {
      const amount = parseMoney(next)
      if (amount !== null) {
        priceItems.push({
          kind: 'INSTALLMENT',
          amount,
          currency: detectCurrency(next, defaultCurrency),
          label: 'Segundo pago',
          dueDate: parseSpanishDate(line),
        })
      }
    }
  }

  // Fallback if total exists without base line
  if (!priceItems.some((item) => item.kind === 'ONLINE_BASE')) {
    const totalIdx = section.findIndex((l) => /^total$/i.test(l))
    if (totalIdx >= 0) {
      const candidate =
        parseMoney(section[totalIdx + 1] ?? '') !== null
          ? section[totalIdx + 1]
          : (section[totalIdx + 2] ?? '')
      const amount = parseMoney(candidate)
      if (amount !== null) {
        const currency = detectCurrency(candidate, defaultCurrency)
        priceItems.push({
          kind: 'ONLINE_BASE',
          amount,
          currency,
          label: formatStayRateLabel(nights, amount, currency),
          dueDate: null,
        })
      }
    }
  }

  if (taxesIncluded === null && priceItems.some((item) => item.kind === 'ONLINE_BASE')) {
    taxesIncluded = true
  }

  return { priceItems, taxesIncluded }
}

export function parseAirbnb(pages: RawPageInput[]): ParsedLodging {
  const page1 = pages[0]
  const page2 = pages.find((p) => p.position === 2) ?? null

  const $p1 = loadHtml(page1.rawHtml)
  const p1Lines = extractTextLines(page1.rawHtml)
  const p2Lines = page2 ? extractTextLines(page2.rawHtml) : []

  const ogTitle = $p1('meta[property="og:title"]').attr('content')?.trim() ?? ''
  const ogDesc = $p1('meta[property="og:description"]').attr('content')?.trim() ?? ''
  const ogImage = $p1('meta[property="og:image"]').attr('content')?.trim() ?? ''
  const h1 = $p1('h1').first().text().replace(/\s+/g, ' ').trim()

  const name = h1 || ogDesc || page1.pageTitle || null

  const p1Params = safeUrlParams(page1.sourceUrl)
  const p2Params = page2 ? safeUrlParams(page2.sourceUrl) : new URLSearchParams()

  const checkIn = p2Params.get('checkin') ?? p1Params.get('check_in') ?? p1Params.get('checkin')
  const checkOut = p2Params.get('checkout') ?? p1Params.get('check_out') ?? p1Params.get('checkout')
  let nights = diffDaysIso(checkIn, checkOut)
  if (nights === null) {
    const nightsMatch = [...p2Lines, ...p1Lines].join('\n').match(/(\d+)\s*(?:noches?|nights?)/i)
    nights = nightsMatch ? parsePositiveInt(nightsMatch[1]) : null
  }

  let adultsCount =
    parsePositiveInt(p2Params.get('numberOfAdults')) ?? parsePositiveInt(p1Params.get('adults'))
  let childrenCount =
    parseNonNegativeInt(p2Params.get('numberOfChildren')) ??
    parseNonNegativeInt(p1Params.get('children'))

  if (adultsCount === null) {
    const guestsLine = p2Lines.find((l) => /\d+\s*adulto/i.test(l))
    if (guestsLine) {
      const aMatch = guestsLine.match(/(\d+)\s*adulto/i)
      const cMatch = guestsLine.match(/(\d+)\s*ni[ñn]o/i)
      adultsCount = aMatch ? parsePositiveInt(aMatch[1]) : null
      if (childrenCount === null) {
        childrenCount = cMatch ? parseNonNegativeInt(cMatch[1]) : 0
      }
    }
  }

  const roomsMatch = ogTitle.match(/(\d+)\s*(?:habitaci[oó]n|habitaciones|bedrooms?)/i)
  const roomsCount = roomsMatch ? parsePositiveInt(roomsMatch[1]) : null

  // Rating (Airbnb is /5 -> normalize to /10)
  let rawRating: number | null = null
  const p2RatingLine = p2Lines.find((l) => /valoraci[oó]n\s+\d+[.,]\d+\s+de\s+5/i.test(l))
  if (p2RatingLine) {
    const m = p2RatingLine.match(/(\d+[.,]\d+)\s+de\s+5/i)
    if (m) rawRating = Number.parseFloat(m[1].replace(',', '.'))
  }
  if (rawRating === null) {
    const ogStar = ogTitle.match(/★\s*(\d+[.,]\d+)/)
    if (ogStar) rawRating = Number.parseFloat(ogStar[1].replace(',', '.'))
  }
  const rating = rawRating !== null ? normalizeRatingTo10(rawRating, 5) : null

  // Images from page 1 (filter out icons/platform assets/avatars)
  const imgCandidates: string[] = []
  if (ogImage) imgCandidates.push(ogImage)
  $p1('img[src]').each((_, el) => {
    const src = $p1(el).attr('src')
    if (!src) return
    if (!src.includes('muscache.com/im/pictures/')) return
    if (/airbnb-platform-assets|\/user\/|\/User\/|profile_pic/i.test(src)) return
    imgCandidates.push(src)
  })
  const images = dedupeImages(imgCandidates, 6)

  const defaultCurrency = p2Params.get('guestCurrency') || 'USD'
  const priceSourceLines = page2 ? p2Lines : p1Lines
  const { priceItems, taxesIncluded } = parseCheckoutPrices(
    priceSourceLines,
    defaultCurrency,
    nights
  )
  const cancellation = parseCancellation(page2 ? p2Lines : p1Lines)

  return {
    provider: 'AIRBNB',
    name,
    sourceUrl: page1.sourceUrl,
    nights,
    roomsCount,
    adultsCount,
    childrenCount,
    rating,
    taxesIncluded,
    refundable: cancellation.refundable,
    cancellationSummary: cancellation.summary,
    breakfastIncluded: null,
    roomSummary: parseRoomSummary(ogTitle),
    images,
    priceItems,
  }
}
