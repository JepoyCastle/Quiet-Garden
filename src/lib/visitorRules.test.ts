import { describe, expect, it } from 'vitest'
import type { Plant } from './types.ts'
import {
  canEditNote,
  canPlantMore,
  canRemovePlant,
  canSeeName,
  canSeeNote,
  canWaterPlant,
  MAX_PLANTS_PER_DEVICE,
  plantsOwnedBy,
} from './visitorRules.ts'

const mine: Plant = {
  id: 'mine',
  zoneId: 'lawn',
  slotIndex: 0,
  ownerKey: 'me',
  ownerName: 'Ines',
  type: 'fern',
  note: 'Hello',
  stage: 0,
  plantedAt: 1,
  lastGrewAt: null,
  growthBanked: false,
  lastWateredAt: null,
  lastWateredByKey: null,
  lastWateredByName: null,
}

const theirs: Plant = { ...mine, id: 'theirs', ownerKey: 'you', ownerName: 'Theo' }

describe('visitor rules', () => {
  it('allows two plants on one device', () => {
    expect(MAX_PLANTS_PER_DEVICE).toBe(2)
    expect(canPlantMore(0)).toBe(true)
    expect(canPlantMore(1)).toBe(true)
    expect(canPlantMore(2)).toBe(false)
  })

  it('lets a visitor water, edit and remove only their own plant', () => {
    expect(canWaterPlant(mine, 'me', false)).toBe(true)
    expect(canWaterPlant(theirs, 'me', false)).toBe(false)
    expect(canEditNote(mine, 'me')).toBe(true)
    expect(canEditNote(theirs, 'me')).toBe(false)
    expect(canRemovePlant(mine, 'me')).toBe(true)
    expect(canRemovePlant(theirs, 'me')).toBe(false)
  })

  it('lets the keeper water any plant and read every note', () => {
    expect(canWaterPlant(theirs, 'me', true)).toBe(true)
    expect(canSeeNote(theirs, 'me', false)).toBe(false)
    expect(canSeeNote(theirs, 'me', true)).toBe(true)
    expect(canSeeNote(mine, 'me', false)).toBe(true)
  })

  it('hides other visitors\' names unless the keeper is looking', () => {
    expect(canSeeName('me', 'me', false)).toBe(true)
    expect(canSeeName('you', 'me', false)).toBe(false)
    expect(canSeeName('you', 'me', true)).toBe(true)
  })

  it('counts only this device\'s plants', () => {
    expect(plantsOwnedBy([mine, theirs], 'me')).toEqual([mine])
  })
})
