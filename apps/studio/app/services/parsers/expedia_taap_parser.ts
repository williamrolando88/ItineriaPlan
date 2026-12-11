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
  parsePositiveInt,
  safeUrlParams,
} from './helpers.js'
import type { ParsedLodging, ParsedPriceItem, RawPageInput } from './types.js'

function parseExpediaRoomsParam(params: URLSearchParams): {
  roomsCount: number | null
  adultsCount: number | null
  childrenCount: number | null
} {
  let rooms = 0
  let adults = 0
  let children = 0

  for (const [key, value] of params.entries()) {
    if (!/^rm\d+$/.test(key)) continue
    rooms += 1
    const aMatch = value.match(/a(\d+)/i)
    if (aMatch) adults += Number.parseInt(aMatch[1], 10)
    const cMatches = value.match(/c\d+/gi)
    if (cMatches) children += cMatches.length
  }

  return {
    roomsCount: rooms > 0 ? rooms : null,
    adultsCount: adults > 0 ? adults : null,
    childrenCount: rooms > 0 ? children : null,
  }
}

function parseExpediaPrices(
  lines: string[],
  defaultCurrency: string
): {
  priceItems: ParsedPriceItem[]
  taxesIncluded: boolean | null
  roomsFromPrice: number | null
  nightsFromPrice: number | null
} {
  const priceItems: ParsedPriceItem[] = []
  let taxesIncluded: boolean | null = null
  let roomsFromPrice: number | null = null
  let nightsFromPrice: number | null = null

  const startIdx = lines.findIndex((l) => /^price details$/i.test(l))
  const endIdx = lines.findIndex(
    (l, i) => i > startIdx && /^your earnings for this booking$/i.test(l)
  )
  const section =
    startIdx >= 0 ? lines.slice(startIdx, endIdx > startIdx ? endIdx : undefined) : lines

  const currencyLine = section.find((l) => /rates are quoted in/i.test(l))
  const currencyNext = currencyLine ? (section[section.indexOf(currencyLine) + 1] ?? '') : ''
  const currency = detectCurrency(`${currencyLine ?? ''} ${currencyNext}`, defaultCurrency)

  for (let i = 0; i < section.length; i++) {
    const line = section[i]

    // "1 room x 1 night" -> next line "$207.58"
    const roomNightMatch = line.match(/^(\d+)\s+rooms?\s*x\s*(\d+)\s+nights?$/i)
    if (roomNightMatch) {
      roomsFromPrice = parsePositiveInt(roomNightMatch[1])
      nightsFromPrice = parsePositiveInt(roomNightMatch[2])
      const amount = parseMoney(section[i + 1] ?? '')
      if (amount !== null) {
        priceItems.push({
          kind: 'ONLINE_BASE',
          amount,
          currency,
          label: formatStayRateLabel(nightsFromPrice, amount, currency),
          dueDate: null,
        })
      }
      continue
    }

    // "Taxes and fees" -> skip tooltip explanation line if needed, find first money line
    if (/^taxes and fees$/i.test(line)) {
      for (let j = i + 1; j <= Math.min(i + 4, section.length - 1); j++) {
        if (/^\$?\s*\d/.test(section[j])) {
          const amount = parseMoney(section[j])
          if (amount !== null) {
            priceItems.push({
              kind: 'ONLINE_TAX',
              amount,
              currency,
              label: 'Impuestos y tasas',
              dueDate: null,
            })
            taxesIncluded = true
          }
          break
        }
      }
    }
  }

  // Fallback if only Total is found
  if (priceItems.length === 0) {
    const totalIdx = section.findIndex((l) => /^total$/i.test(l))
    if (totalIdx >= 0) {
      const amount = parseMoney(section[totalIdx + 1] ?? '')
      if (amount !== null) {
        priceItems.push({
          kind: 'ONLINE_BASE',
          amount,
          currency,
          label: 'Total',
          dueDate: null,
        })
        taxesIncluded = true
      }
    }
  }

  return { priceItems, taxesIncluded, roomsFromPrice, nightsFromPrice }
}

function parseCancellation(lines: string[]): {
  refundable: RefundablePolicy
  summary: string | null
} {
  const fullLine = lines.find((l) => /fully refundable before/i.test(l))
  if (fullLine) {
    return { refundable: 'YES', summary: fullLine }
  }

  const policyIdx = lines.findIndex((l) => /^cancellation policy$/i.test(l))
  if (policyIdx >= 0) {
    const slice = lines.slice(policyIdx + 1, policyIdx + 5)
    const joined = slice.join(' ')
    if (/fully refundable/i.test(joined)) {
      return { refundable: 'YES', summary: slice.slice(0, 2).join(' ') }
    }
    if (/non-?refundable/i.test(joined)) {
      return { refundable: 'NO', summary: slice[0] ?? 'Non-refundable' }
    }
  }

  return { refundable: 'UNKNOWN', summary: null }
}

export function parseExpediaTaap(pages: RawPageInput[]): ParsedLodging {
  const page1 = pages[0]
  const page2 = pages.find((p) => p.position === 2) ?? null

  const $p1 = loadHtml(page1.rawHtml)
  const p1Lines = extractTextLines(page1.rawHtml)
  const p2Lines = page2 ? extractTextLines(page2.rawHtml) : []

  const h1 = $p1('h1').first().text().replace(/\s+/g, ' ').trim()
  const name = h1 || page1.pageTitle || null

  const p1Params = safeUrlParams(page1.sourceUrl)
  const urlGuests = parseExpediaRoomsParam(p1Params)
  const defaultCurrency = p1Params.get('top_cur') || 'USD'

  const priceSource = page2 ? p2Lines : p1Lines
  const { priceItems, taxesIncluded, roomsFromPrice, nightsFromPrice } = parseExpediaPrices(
    priceSource,
    defaultCurrency
  )

  let nights = diffDaysIso(p1Params.get('chkin'), p1Params.get('chkout')) ?? nightsFromPrice
  if (nights === null) {
    const m = [...p2Lines, ...p1Lines].join('\n').match(/(\d+)-night stay/i)
    nights = m ? parsePositiveInt(m[1]) : null
  }

  // Rating on P2 Trip Summary ("9.2" followed by "Wonderful" / "Excellent" / "Very good" / "(... reviews)")
  let rating: number | null = null
  const summaryIdx = p2Lines.findIndex((l) => /^trip summary$/i.test(l))
  if (summaryIdx >= 0) {
    const summarySlice = p2Lines.slice(summaryIdx, summaryIdx + 15)
    const ratingLine = summarySlice.find(
      (l, idx) =>
        /^\d{1,2}(?:\.\d)?$/.test(l) &&
        /reviews|wonderful|excellent|very good|good|exceptional/i.test(
          `${summarySlice[idx + 1] ?? ''} ${summarySlice[idx + 2] ?? ''}`
        )
    )
    if (ratingLine) {
      rating = normalizeRatingTo10(Number.parseFloat(ratingLine), 10)
    }
  }

  // Room summary from P2 ("1 Property:" -> next line e.g. "Villa, 1 Bedroom")
  let roomSummary: string | null = null
  const propIdx = p2Lines.findIndex((l) => /^\d+\s+propert(?:y|ies):$/i.test(l))
  if (propIdx >= 0 && p2Lines[propIdx + 1]) {
    roomSummary = p2Lines[propIdx + 1]
  }

  const cancellation = parseCancellation(page2 ? p2Lines : p1Lines)

  // Breakfast check from selected room summary on P2
  let breakfastIncluded: boolean | null = null
  if (summaryIdx >= 0) {
    const summaryText = p2Lines.slice(summaryIdx, summaryIdx + 25).join(' ')
    if (/breakfast included|free breakfast/i.test(summaryText)) {
      breakfastIncluded = true
    }
  }

  // Images from Page 1 (Expedia lodging CDN photos)
  const imgCandidates: string[] = []
  $p1('img[src]').each((_, el) => {
    const src = $p1(el).attr('src')
    if (!src) return
    if (/images\.trvl-media\.com\/lodging\//i.test(src)) {
      imgCandidates.push(src)
    }
  })
  const images = dedupeImages(imgCandidates, 6)

  return {
    provider: 'EXPEDIA_TAAP',
    name,
    sourceUrl: page1.sourceUrl,
    nights,
    roomsCount: roomsFromPrice ?? urlGuests.roomsCount,
    adultsCount: urlGuests.adultsCount,
    childrenCount: urlGuests.childrenCount,
    rating,
    taxesIncluded,
    refundable: cancellation.refundable,
    cancellationSummary: cancellation.summary,
    breakfastIncluded,
    roomSummary,
    images,
    priceItems,
  }
}
