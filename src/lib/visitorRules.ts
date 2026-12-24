import type { Plant } from './types.ts'

/** One browser may keep at most this many plants in the shared garden. */
export const MAX_PLANTS_PER_DEVICE = 2

export function plantsOwnedBy(plants: readonly Plant[], ownerKey: string): Plant[] {
  return plants.filter((plant) => plant.ownerKey === ownerKey)
}

export function canPlantMore(ownedCount: number): boolean {
  return ownedCount < MAX_PLANTS_PER_DEVICE
}

/** Visitors water only what they planted. The keeper may water any plant. */
export function canWaterPlant(plant: Plant, ownerKey: string, isKeeper: boolean): boolean {
  return isKeeper || plant.ownerKey === ownerKey
}

/** Notes are messages for the keeper. The writer can still see and edit their own. */
export function canSeeNote(plant: Plant, ownerKey: string, isKeeper: boolean): boolean {
  return isKeeper || plant.ownerKey === ownerKey
}

/** Names stay with the keeper, and with the person those names belong to. */
export function canSeeName(ownerKeyOnPlant: string, visitorKey: string, isKeeper: boolean): boolean {
  return isKeeper || ownerKeyOnPlant === visitorKey
}

export function canEditNote(plant: Plant, ownerKey: string): boolean {
  return plant.ownerKey === ownerKey
}

export function canRemovePlant(plant: Plant, ownerKey: string): boolean {
  return plant.ownerKey === ownerKey
}
