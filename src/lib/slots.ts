import type { Slot, ZoneId } from './types.ts'

/**
 * Which slots a zone offers. A zone starts with the places drawn in its scene. Once most of
 * those are taken it grows by whole bands of new ones below, so there is always room for one
 * more person and nobody's plant ever has to move.
 */

/** Places in each zone's own scene. Fixed for good: saved plants refer to them by number. */
export const SCENE_SLOTS: Record<ZoneId, number> = {
  lawn: 18,
  pond: 12,
  pergola: 12,
  hydroponics: 12,
  orchard: 12,
}

export const SLOTS_PER_BAND = 6

/** The garden grows as soon as four in five of the visible places are taken. */
const CROWDED = { taken: 4, outOf: 5 }

export function slotKey({ zoneId, slotIndex }: Slot): string {
  return `${zoneId}:${slotIndex}`
}

/** How many extra bands a zone needs, given the numbers of its occupied slots. */
export function bandsNeeded(zoneId: ZoneId, occupied: readonly number[]): number {
  const inScene = SCENE_SLOTS[zoneId]
  const last = occupied.reduce((highest, slotIndex) => Math.max(highest, slotIndex), -1)
  const toShowAll = Math.ceil((last + 1 - inScene) / SLOTS_PER_BAND)
  const crowdedAt = (occupied.length * CROWDED.outOf) / CROWDED.taken
  const toStayRoomy = Math.floor((crowdedAt - inScene) / SLOTS_PER_BAND) + 1
  return Math.max(0, toShowAll, toStayRoomy)
}

export function slotCount(zoneId: ZoneId, bands: number): number {
  return SCENE_SLOTS[zoneId] + bands * SLOTS_PER_BAND
}

export function nextFreeSlot(zoneId: ZoneId, taken: ReadonlySet<string>): Slot {
  let slotIndex = 0
  while (taken.has(slotKey({ zoneId, slotIndex }))) slotIndex += 1
  return { zoneId, slotIndex }
}
