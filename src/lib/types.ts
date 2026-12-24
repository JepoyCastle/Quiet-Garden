/** Shared vocabulary for the garden. Everything here is plain, serialisable data. */

export const PLANT_TYPES = [
  'fern',
  'succulent',
  'wildflower',
  'mushroom',
  'sunflower',
  'daisy',
  'waterlily',
  'orchid',
  'tomato',
  'eggplant',
  'chili',
  'kangkong',
  'calamansi',
  'strawberry',
  'mango_tree',
  'cherry_blossom',
] as const
export type PlantType = (typeof PLANT_TYPES)[number]

export const ZONE_IDS = ['lawn', 'pond', 'pergola', 'hydroponics', 'orchard'] as const
export type ZoneId = (typeof ZONE_IDS)[number]

/** One place to plant. Every zone counts its slots from 0 and never runs out of them. */
export interface Slot {
  zoneId: ZoneId
  slotIndex: number
}

/** 0 seed, 1 sprout, 2 growing, 3 full bloom or ready to harvest. */
export type GrowthStage = 0 | 1 | 2 | 3

/**
 * How a plant is feeling right now. Always derived from timestamps, never stored.
 * - fresh:   watered recently, or it is raining
 * - settled: content, nothing special going on
 * - dormant: asleep and a little dusty until someone waters it (plants never die)
 */
export type PlantMood = 'fresh' | 'settled' | 'dormant'

/** One row in the garden. Timestamps are epoch milliseconds. */
export interface Plant extends Slot {
  id: string
  ownerKey: string
  ownerName: string
  type: PlantType
  note: string
  stage: GrowthStage
  plantedAt: number
  /** When the plant last moved up a stage; null while it is still a seed. */
  lastGrewAt: number | null
  /** Watered during the cooldown: the next stage arrives by itself once 24h have passed. */
  growthBanked: boolean
  lastWateredAt: number | null
  lastWateredByKey: string | null
  lastWateredByName: string | null
}

/** Garden-wide weather, controlled by whoever is hosting. */
export interface Weather {
  raining: boolean
  /** Last time the rain gave every plant a proper drink. */
  lastSoakAt: number | null
}

/** New values for some of a plant's fields. */
export type PlantChange = Pick<Plant, 'id'> & Partial<Plant>

export interface GardenSnapshot {
  plants: Plant[]
  weather: Weather
  /** Something in it could not be saved and is gone once the page is closed. */
  onlyInMemory?: boolean
  /** The keeper is signed in here, so every plant came with its name and note. */
  asKeeper?: boolean
  /** Plants this visitor made before there were accounts could not be given back to them yet. */
  plantsWaiting?: boolean
}

/** Someone who can plant and water. `name` is empty until they introduce themselves. */
export interface Visitor {
  ownerKey: string
  name: string
}

/** Who is holding the watering can. `ownerKey` is null for the rain. */
export interface Waterer {
  ownerKey: string | null
  name: string
}
