import type { RefundablePolicy } from '#types/lodging'
import {
  dedupeImages,
  detectCurrency,
  extractTextLines,
  formatStayRateLabel,
  loadHtml,
  normalizeRatingTo10,
  parseMoney,
  parseNonNegativeInt,
  parsePositiveInt,
  round2,
} from './helpers.js'
import type { ParsedLodging, ParsedPriceItem, RawPageInput } from './types.js'

function parsePayAtPropertyFees(lines: string[], nights: number): ParsedPriceItem[] {
  const items: ParsedPriceItem[] = []
  const idx = lines.findIndex((l) => /se pagan en el alojamiento|payable at the property/i.test(l))
  if (idx < 0) return items

  // Scan next few lines until disclaimer/next section
  for (let i = idx + 1; i < Math.min(idx + 8, lines.length); i++) {
    const line = lines[i]
    if (/la lista anterior|cargos opcionales|desayuno a la carta/i.test(line)) break
    const amountMatch = line.match(/([^:]+):\s*([0-9.,]+)\s*(USD|EUR|GBP|MXN|CRC)\b(.*)$/i)
    if (!amountMatch) continue

    const rawLabel = amountMatch[1].trim()
    const unitAmount = parseMoney(amountMatch[2])
    const currency = amountMatch[3].toUpperCase()
    const suffix = amountMatch[4] ?? ''
    if (unitAmount === null) continue

    const isPerNight = /por noche|per night/i.test(suffix)
    const stayAmount = isPerNight ? round2(unitAmount * nights) : unitAmount
    const label = isPerNight
      ? formatStayRateLabel(nights, stayAmount, currency, rawLabel)
      : rawLabel

    items.push({
      kind: 'PAY_AT_PROPERTY',
      amount: stayAmount,
      currency,
      label,
      dueDate: null,
    })
  }

  return items
}

export function parseAzabache(pages: RawPageInput[]): ParsedLodging {
  const page1 = pages[0]
  const page2 = pages.find((p) => p.position === 2) ?? null

  const $p1 = loadHtml(page1.rawHtml)
  const p1Lines = extractTextLines(page1.rawHtml)
  const p2Lines = page2 ? extractTextLines(page2.rawHtml) : []

  const h1 = $p1('h1').first().text().replace(/\s+/g, ' ').trim()
  const ogTitle = $p1('meta[property="og:title"]').attr('content')?.trim() ?? ''
  const name = h1 || ogTitle || page1.pageTitle || null

  // Nights
  let nights: number | null = null
  const nochesIdx = p2Lines.findIndex((l) => /^noches$/i.test(l))
  if (nochesIdx >= 0) {
    nights = parsePositiveInt(p2Lines[nochesIdx + 1])
  }
  if (nights === null) {
    const m = p1Lines.join('\n').match(/(\d+)\s+noches?/i)
    nights = m ? parsePositiveInt(m[1]) : null
  }

  // Guests & rooms
  let adultsCount: number | null = null
  let childrenCount: number | null = null
  let roomsCount: number | null = null

  const p2AdultsLine = p2Lines.find((l) => /^\d+\s+adultos?/i.test(l))
  if (p2AdultsLine) {
    const aMatch = p2AdultsLine.match(/(\d+)\s+adultos?/i)
    const cMatch = p2AdultsLine.match(/(\d+)\s+ni[ñn]os?/i)
    adultsCount = aMatch ? parsePositiveInt(aMatch[1]) : null
    childrenCount = cMatch ? parseNonNegativeInt(cMatch[1]) : 0
  }

  const p1RoomGuestLine = p1Lines.find((l) => /\d+\s+habitaci[oó]n/i.test(l))
  if (p1RoomGuestLine) {
    const rMatch = p1RoomGuestLine.match(/(\d+)\s+habitaci/i)
    roomsCount = rMatch ? parsePositiveInt(rMatch[1]) : null
    if (adultsCount === null) {
      const aMatch = p1RoomGuestLine.match(/(\d+)\s+adulto/i)
      adultsCount = aMatch ? parsePositiveInt(aMatch[1]) : null
    }
    if (childrenCount === null) {
      const cMatch = p1RoomGuestLine.match(/(\d+)\s+ni[ñn]o/i)
      childrenCount = cMatch ? parseNonNegativeInt(cMatch[1]) : 0
    }
  }

  // Rating (P2 "8,5" before "Muy bueno" / "Excelente", fallback P1 "8,6/10")
  let rating: number | null = null
  const p2RatingIdx = p2Lines.findIndex(
    (l, idx) =>
      /^\d{1,2}[.,]\d$/.test(l) &&
      /muy bueno|excelente|fabuloso|bueno|genial/i.test(p2Lines[idx + 1] ?? '')
  )
  if (p2RatingIdx >= 0) {
    rating = normalizeRatingTo10(Number.parseFloat(p2Lines[p2RatingIdx].replace(',', '.')), 10)
  } else {
    const p1RatingLine = p1Lines.find((l) => /^\d{1,2}[.,]\d\/10/i.test(l))
    if (p1RatingLine) {
      const m = p1RatingLine.match(/^(\d{1,2}[.,]\d)\/10/)
      if (m) rating = normalizeRatingTo10(Number.parseFloat(m[1].replace(',', '.')), 10)
    }
  }

  // Meal plan -> breakfastIncluded + roomSummary (on P2, room name is right above meal plan)
  const mealPattern =
    /^(solo habitaci[oó]n|alojamiento y desayuno|desayuno incluido|media pensi[oó]n|pensi[oó]n completa|todo incluido)$/i
  const mealIdx = p2Lines.findIndex((l) => mealPattern.test(l))
  const mealLine =
    mealIdx >= 0 ? p2Lines[mealIdx] : (p1Lines.find((l) => mealPattern.test(l)) ?? null)

  let breakfastIncluded: boolean | null = null
  if (mealLine) {
    breakfastIncluded = /desayuno|media pensi[oó]n|pensi[oó]n completa|todo incluido/i.test(
      mealLine
    )
  }

  const roomSummary = mealIdx > 0 ? p2Lines[mealIdx - 1] : null

  // Cancellation
  let refundable: RefundablePolicy = 'UNKNOWN'
  let cancellationSummary: string | null = null
  const p1FreeCancel = p1Lines.find((l) => /sin gastos de cancelaci[oó]n hasta/i.test(l))
  if (p1FreeCancel) {
    refundable = 'YES'
    cancellationSummary = p1FreeCancel
  } else if (p2Lines.some((l) => /cancelaci[oó]n gratuita/i.test(l))) {
    refundable = 'YES'
    cancellationSummary = 'Cancelación gratuita'
  } else if (p2Lines.some((l) => /no reembolsable/i.test(l))) {
    refundable = 'NO'
    cancellationSummary = 'No reembolsable'
  }

  // Prices: P2 "(US$394 Precio total)" + P1 pay-at-property fees
  const priceItems: ParsedPriceItem[] = []
  const totalLine = p2Lines.find((l) => /precio total/i.test(l) && /\d/.test(l))
  if (totalLine) {
    const amount = parseMoney(totalLine)
    if (amount !== null) {
      const currency = detectCurrency(totalLine, 'USD')
      priceItems.push({
        kind: 'ONLINE_BASE',
        amount,
        currency,
        label: formatStayRateLabel(nights, amount, currency),
        dueDate: null,
      })
    }
  }

  const propertyFees = parsePayAtPropertyFees(p1Lines, nights ?? 1)
  priceItems.push(...propertyFees)

  // Images from Page 1 (exclude agency logos and tiny UI icons)
  const imgCandidates: string[] = []
  $p1('img[src]').each((_, el) => {
    const src = $p1(el).attr('src')
    if (!src) return
    if (/agencylogos|logo|icon|flag|sprite/i.test(src)) return
    if (src.startsWith('http://') || src.startsWith('https://')) {
      imgCandidates.push(src)
    }
  })
  const images = dedupeImages(imgCandidates, 6)

  return {
    provider: 'AZABACHE',
    name,
    sourceUrl: page1.sourceUrl,
    nights,
    roomsCount,
    adultsCount,
    childrenCount,
    rating,
    taxesIncluded: priceItems.some((item) => item.kind === 'ONLINE_BASE') ? true : null,
    refundable,
    cancellationSummary,
    breakfastIncluded,
    roomSummary,
    images,
    priceItems,
  }
}
