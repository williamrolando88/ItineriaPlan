import type { PlatformType, PriceItemKind, RefundablePolicy } from '#types/lodging'

export type RawPageInput = {
  position: number
  sourceUrl: string
  pageTitle: string | null
  rawHtml: string
}

export type ParsedPriceItem = {
  kind: PriceItemKind
  amount: number
  currency: string
  label: string
  dueDate: string | null
}

export type ParsedLodging = {
  provider: PlatformType
  name: string | null
  sourceUrl: string
  nights: number | null
  roomsCount: number | null
  adultsCount: number | null
  childrenCount: number | null
  rating: number | null
  taxesIncluded: boolean | null
  refundable: RefundablePolicy
  cancellationSummary: string | null
  breakfastIncluded: boolean | null
  roomSummary: string | null
  images: string[]
  priceItems: ParsedPriceItem[]
}
