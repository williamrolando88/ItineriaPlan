export const PLATFORM_TYPES = ['AIRBNB', 'EXPEDIA_TAAP', 'AZABACHE', 'BOOKING', 'OTHER'] as const
export type PlatformType = (typeof PLATFORM_TYPES)[number]
