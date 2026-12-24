import { ZONE_IDS } from './types.ts'
import type { ZoneId } from './types.ts'

export interface Zone {
  name: string
  /** For the switcher on a small screen. */
  shortName: string
}

export const ZONES: Record<ZoneId, Zone> = {
  lawn: { name: 'Sunny Lawn', shortName: 'Lawn' },
  pond: { name: 'Lotus Pond', shortName: 'Pond' },
  pergola: { name: 'Orchid Pergola', shortName: 'Pergola' },
  hydroponics: { name: 'Kitchen Rack', shortName: 'Kitchen' },
  orchard: { name: 'Small Orchard', shortName: 'Orchard' },
}

export const FIRST_ZONE: ZoneId = 'lawn'

export function isZoneId(value: unknown): value is ZoneId {
  return ZONE_IDS.includes(value as ZoneId)
}
