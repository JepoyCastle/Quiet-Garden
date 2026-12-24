import { PLANT_CATALOG } from './plantCatalog.ts'
import type { GrowthStage, Plant, PlantMood, Waterer } from './types.ts'

/**
 * Every rule about growing, resting and watering lives here as pure functions of
 * (plant, now). Nothing in this file reads the clock or touches storage.
 */

export const HOUR_MS = 60 * 60 * 1000
export const DAY_MS = 24 * HOUR_MS

/** A plant moves up at most one stage per this long. */
export const GROWTH_COOLDOWN_MS = DAY_MS
export const MAX_STAGE: GrowthStage = 3

export const NOTE_MAX_LENGTH = 80
export const NAME_MAX_LENGTH = 24

export interface PlantView {
  stage: GrowthStage
  mood: PlantMood
}

function nextStage(stage: GrowthStage): GrowthStage {
  return Math.min(stage + 1, MAX_STAGE) as GrowthStage
}

/** Time since the last drink, or since planting if it has never had one. Never negative. */
function dryForMs(plant: Plant, now: number): number {
  return Math.max(0, now - (plant.lastWateredAt ?? plant.plantedAt))
}

/** Applies growth that was banked by an earlier watering and has since come due. */
export function settleGrowth(plant: Plant, now: number): Plant {
  if (!plant.growthBanked || plant.lastGrewAt === null) return plant
  const dueAt = plant.lastGrewAt + GROWTH_COOLDOWN_MS
  if (now < dueAt) return plant
  return { ...plant, stage: nextStage(plant.stage), lastGrewAt: dueAt, growthBanked: false }
}

export function getMood(plant: Plant, now: number, raining: boolean): PlantMood {
  if (raining) return 'fresh'
  const rule = PLANT_CATALOG[plant.type]
  const dry = dryForMs(plant, now)
  if (dry >= rule.dormantAfterDays * DAY_MS) return 'dormant'
  if (plant.lastWateredAt !== null && dry < rule.freshForDays * DAY_MS) return 'fresh'
  return 'settled'
}

/** What the plant looks like right now. */
export function getPlantView(plant: Plant, now: number, raining: boolean): PlantView {
  return { stage: settleGrowth(plant, now).stage, mood: getMood(plant, now, raining) }
}

/** Refreshes the soil without any growth. Used for damp ground when the rain stops. */
export function moisten(plant: Plant, now: number, by: Waterer): Plant {
  return {
    ...settleGrowth(plant, now),
    lastWateredAt: now,
    lastWateredByKey: by.ownerKey,
    lastWateredByName: by.name,
  }
}

/**
 * Gives a plant a proper drink. It wakes up if it was dormant, and grows one stage if the
 * cooldown allows. During the cooldown the drink is banked instead of wasted: the next
 * stage shows up once 24 hours have passed. At most one stage can be banked.
 */
export function waterPlant(plant: Plant, now: number, by: Waterer): Plant {
  const damp = moisten(plant, now, by)
  if (damp.stage >= MAX_STAGE) return damp
  const cooledDown = damp.lastGrewAt === null || now - damp.lastGrewAt >= GROWTH_COOLDOWN_MS
  if (!cooledDown) return { ...damp, growthBanked: true }
  return { ...damp, stage: nextStage(damp.stage), lastGrewAt: now, growthBanked: false }
}

/** "Maya's fern", "The Parkers' fern". Without a name, "A fern" or "An orchid". */
export function describePlant(plant: Plant, showOwner = plant.ownerName !== ''): string {
  const label = PLANT_CATALOG[plant.type].label.toLowerCase()
  if (!showOwner) return `${/^[aeiou]/i.test(label) ? 'An' : 'A'} ${label}`
  const owner = plant.ownerName
  const possessive = /s$/i.test(owner) ? `${owner}'` : `${owner}'s`
  return `${possessive} ${label}`
}

/** A short, kind sentence about what a watering just did. */
export function describeWatering(before: Plant, after: Plant, now: number): string {
  const whose = describePlant(after)
  const grew = after.stage > settleGrowth(before, now).stage
  if (getMood(before, now, false) === 'dormant') {
    return grew ? `${whose} woke up and grew a little.` : `${whose} woke up.`
  }
  if (grew) {
    if (after.stage < MAX_STAGE) return `${whose} grew a little.`
    return PLANT_CATALOG[after.type].bearsFruit
      ? `${whose} is ready to harvest.`
      : `${whose} is in full bloom.`
  }
  return `${whose} enjoyed that.`
}

/** What the plant is up to, for the tag panel. */
export function describeGrowth(plant: Plant, now: number): string {
  const current = settleGrowth(plant, now)
  if (current.stage >= MAX_STAGE) return 'Fully grown.'
  const waitMs =
    current.lastGrewAt === null ? 0 : current.lastGrewAt + GROWTH_COOLDOWN_MS - now
  if (waitMs <= 0) return 'Ready to grow with its next drink.'
  const hours = Math.ceil(waitMs / HOUR_MS)
  const wait = hours === 1 ? 'about an hour' : `about ${hours} hours`
  return current.growthBanked
    ? `Will grow in ${wait}.`
    : `Resting. Water it now and it will grow in ${wait}.`
}

/** "just now", "3 hours ago", "a day ago", "9 days ago". */
export function describeTimeAgo(then: number | null, now: number): string {
  if (then === null) return 'not yet'
  const elapsed = Math.max(0, now - then)
  if (elapsed < 2 * 60 * 1000) return 'just now'
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / 60_000)} minutes ago`
  if (elapsed < DAY_MS) {
    const hours = Math.floor(elapsed / HOUR_MS)
    return hours === 1 ? 'an hour ago' : `${hours} hours ago`
  }
  const days = Math.floor(elapsed / DAY_MS)
  return days === 1 ? 'a day ago' : `${days} days ago`
}
