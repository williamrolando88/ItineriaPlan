import type { PlatformType } from '#types/lodging'
import { parseAirbnb } from './airbnb_parser.js'
import { parseAzabache } from './azabache_parser.js'
import { parseExpediaTaap } from './expedia_taap_parser.js'
import type { ParsedLodging, RawPageInput } from './types.js'

export function parseLodgingCapture(provider: PlatformType, pages: RawPageInput[]): ParsedLodging {
  if (pages.length === 0) {
    throw new Error('No hay páginas HTML para procesar.')
  }

  const ordered = [...pages].sort((a, b) => a.position - b.position)

  switch (provider) {
    case 'AIRBNB':
      return parseAirbnb(ordered)
    case 'EXPEDIA_TAAP':
      return parseExpediaTaap(ordered)
    case 'AZABACHE':
      return parseAzabache(ordered)
    default:
      throw new Error(`No existe parser configurado para el proveedor ${provider}.`)
  }
}

export type { ParsedLodging, ParsedPriceItem, RawPageInput } from './types.js'
