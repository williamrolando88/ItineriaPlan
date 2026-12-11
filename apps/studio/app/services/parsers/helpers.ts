import * as cheerio from 'cheerio'

const SPANISH_MONTHS: Record<string, string> = {
  ene: '01',
  feb: '02',
  mar: '03',
  abr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  ago: '08',
  sep: '09',
  sept: '09',
  oct: '10',
  nov: '11',
  dic: '12',
}

export function loadHtml(html: string) {
  return cheerio.load(html)
}

export function extractTextLines(html: string): string[] {
  const withoutScripts = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
  const withNewlines = withoutScripts.replace(/<[^>]+>/g, '\n')
  return withNewlines
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

export function parseMoney(raw: string): number | null {
  const match = raw.match(/(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)/)
  if (!match) return null
  let token = match[1]
  // Decide decimal vs thousands separator
  const lastComma = token.lastIndexOf(',')
  const lastDot = token.lastIndexOf('.')
  if (lastComma > lastDot && token.length - lastComma - 1 <= 2) {
    token = token.replaceAll('.', '').replace(',', '.')
  } else {
    token = token.replaceAll(',', '')
  }
  const value = Number.parseFloat(token)
  return Number.isFinite(value) ? round2(value) : null
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function formatAmountWithCurrency(amount: number, currency: string): string {
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  if (currency === 'EUR') return `€${formatted} EUR`
  if (currency === 'GBP') return `£${formatted} GBP`
  return `$${formatted} ${currency}`
}

export function formatStayRateLabel(
  nights: number | null,
  totalAmount: number,
  currency: string,
  prefix?: string
): string {
  if (!nights || nights <= 0) {
    return prefix ?? 'Alojamiento'
  }
  const nightly = round2(totalAmount / nights)
  const unitText = `${nights} ${nights === 1 ? 'noche' : 'noches'} x ${formatAmountWithCurrency(nightly, currency)}`
  return prefix ? `${prefix} · ${unitText}` : unitText
}

export function normalizeRatingTo10(score: number, scale: 5 | 10): number | null {
  if (!Number.isFinite(score) || score <= 0) return null
  const normalized = scale === 5 ? score * 2 : score
  if (normalized > 10) return null
  return round2(normalized)
}

export function diffDaysIso(start?: string | null, end?: string | null): number | null {
  if (!start || !end) return null
  const s = Date.parse(`${start}T00:00:00Z`)
  const e = Date.parse(`${end}T00:00:00Z`)
  if (!Number.isFinite(s) || !Number.isFinite(e)) return null
  const days = Math.round((e - s) / 86_400_000)
  return days > 0 ? days : null
}

export function parseSpanishDate(raw: string): string | null {
  const match = raw
    .toLowerCase()
    .match(
      /(\d{1,2})\s+(?:de\s+)?(ene|feb|mar|abr|may|jun|jul|ago|sept?|oct|nov|dic)[a-z]*\s+(?:de\s+)?(\d{4})/
    )
  if (!match) return null
  const day = match[1].padStart(2, '0')
  const month = SPANISH_MONTHS[match[2]]
  const year = match[3]
  return month ? `${year}-${month}-${day}` : null
}

export function detectCurrency(text: string, fallback = 'USD'): string {
  if (/\bEUR\b|€/.test(text)) return 'EUR'
  if (/\bGBP\b|£/.test(text)) return 'GBP'
  if (/\bMXN\b/.test(text)) return 'MXN'
  if (/\bCRC\b|col[oó]n/i.test(text)) return 'CRC'
  if (/\bUSD\b|US\$|US dollars/i.test(text)) return 'USD'
  return fallback
}

export function dedupeImages(urls: string[], max = 6): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of urls) {
    const clean = raw.trim()
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) continue
    const key = clean.split('?')[0]
    if (seen.has(key)) continue
    seen.add(key)
    result.push(clean)
    if (result.length >= max) break
  }
  return result
}

export function safeUrlParams(url: string): URLSearchParams {
  try {
    return new URL(url).searchParams
  } catch {
    return new URLSearchParams()
  }
}

export function parsePositiveInt(raw?: string | null): number | null {
  if (!raw) return null
  const parsed = Number.parseInt(raw, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

export function parseNonNegativeInt(raw?: string | null): number | null {
  if (raw === undefined || raw === null || raw === '') return null
  const parsed = Number.parseInt(raw, 10)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
}
