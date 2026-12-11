export const PLATFORM_TYPES = ['AIRBNB', 'EXPEDIA_TAAP', 'AZABACHE', 'OTHER'] as const
export type PlatformType = (typeof PLATFORM_TYPES)[number]

export const REFUNDABLE_POLICIES = ['YES', 'NO', 'PARTIAL', 'UNKNOWN'] as const
export type RefundablePolicy = (typeof REFUNDABLE_POLICIES)[number]

export const PRICE_ITEM_KINDS = [
  'ONLINE_BASE',
  'ONLINE_TAX',
  'PAY_AT_PROPERTY',
  'INSTALLMENT',
] as const
export type PriceItemKind = (typeof PRICE_ITEM_KINDS)[number]
