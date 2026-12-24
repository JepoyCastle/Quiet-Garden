import { PLANT_CATALOG } from './plantCatalog.ts'
import { nextFreeSlot, SCENE_SLOTS, slotKey, SLOTS_PER_BAND } from './slots.ts'
import { PLANT_TYPES } from './types.ts'
import type { Plant, Slot, ZoneId } from './types.ts'
import { FIRST_ZONE, isZoneId } from './zones.ts'

/**
 * Turns whatever was saved into plants, each with a place of its own. Gardens from before there
 * were zones have a `spotId` such as "spot-07" instead of a zone and slot; those were the places
 * on what is now the lawn, so they keep them.
 */

type PlantWithoutPlace = Omit<Plant, keyof Slot>

interface SavedRow {
  plant: PlantWithoutPlace
  /** The place it was saved with, or null if that cannot be read. */
  saved: Slot | null
  /** Where to look for a free place if it needs one. */
  fallback: ZoneId
  /** The row was saved in today's form. */
  current: boolean
}

export interface ReadResult {
  plants: Plant[]
  /** Rows this version cannot read, such as a plant type from a newer one. Kept, not shown. */
  strangers: object[]
  /** At least one plant was given a place or an id that is not in its saved row yet. */
  repaired: boolean
}

export function readRows(saved: unknown): ReadResult {
  const rows: SavedRow[] = []
  const strangers: object[] = []
  for (const value of Array.isArray(saved) ? saved : []) {
    if (typeof value !== 'object' || value === null) continue
    const row = readRow(value, saved as unknown[])
    if (row) rows.push(row)
    else strangers.push(value)
  }

  // Everyone who has a place keeps it. Only then do the others get the places left over.
  const taken = new Set<string>()
  const kept = rows.map(({ saved: slot }) => {
    if (!slot || taken.has(slotKey(slot))) return null
    taken.add(slotKey(slot))
    return slot
  })
  const ids = idsOfTheirOwn(rows.map(({ plant }) => plant.id))
  const plants = rows.map(({ plant, fallback }, index) => {
    const { zoneId, slotIndex } = kept[index] ?? nextFreeSlot(fallback, taken)
    taken.add(slotKey({ zoneId, slotIndex }))
    return { ...plant, id: ids[index] ?? plant.id, zoneId, slotIndex }
  })
  const repaired = rows.some((row, index) => {
    return !row.current || !kept[index] || ids[index] !== row.plant.id
  })
  return { plants, strangers, repaired }
}

/**
 * Plants are saved by id, so two with the same one would become the same plant at the next rain.
 * The first keeps it and the others get a number behind it, the same one every time.
 */
function idsOfTheirOwn(ids: readonly string[]): string[] {
  const used = new Set(ids)
  const seen = new Set<string>()
  return ids.map((id) => {
    let own = id
    for (let number = 2; seen.has(own) || (own !== id && used.has(own)); number += 1) {
      own = `${id}-${number}`
    }
    seen.add(own)
    return own
  })
}

/** Missing timestamps are repaired. Gives null for something that is not a plant. */
function readRow(value: object, all: readonly unknown[]): SavedRow | null {
  const { zoneId, slotIndex, spotId, ...row } = value as Plant & { spotId?: unknown }
  const recognisable =
    typeof row.id === 'string' &&
    typeof row.ownerKey === 'string' &&
    typeof row.ownerName === 'string' &&
    typeof row.note === 'string' &&
    typeof row.plantedAt === 'number' &&
    PLANT_TYPES.includes(row.type) &&
    [0, 1, 2, 3].includes(row.stage)
  if (!recognisable) return null

  const current = isZoneId(zoneId) && isSlotIndex(slotIndex, zoneId, all.length)
  return {
    plant: {
      ...row,
      lastGrewAt: typeof row.lastGrewAt === 'number' ? row.lastGrewAt : null,
      growthBanked: row.growthBanked === true,
      lastWateredAt: typeof row.lastWateredAt === 'number' ? row.lastWateredAt : null,
      lastWateredByKey: row.lastWateredByKey ?? null,
      lastWateredByName: row.lastWateredByName ?? null,
    },
    saved: current ? { zoneId, slotIndex } : placeOfSpot(spotId),
    fallback: isZoneId(zoneId) ? zoneId : spotId ? FIRST_ZONE : PLANT_CATALOG[row.type].homeZones[0],
    current,
  }
}

/**
 * There is no last slot, but there are numbers no garden of this size could have reached, and
 * drawing the ground all the way down to one of those would take forever.
 */
function isSlotIndex(value: unknown, zoneId: ZoneId, plantCount: number): value is number {
  const reachable = SCENE_SLOTS[zoneId] + (plantCount + 100) * SLOTS_PER_BAND
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < reachable
}

function placeOfSpot(spotId: unknown): Slot | null {
  const number = typeof spotId === 'string' ? Number(/^spot-(\d+)$/.exec(spotId)?.[1]) : NaN
  if (!(number >= 1 && number <= SCENE_SLOTS[FIRST_ZONE])) return null
  return { zoneId: FIRST_ZONE, slotIndex: number - 1 }
}
