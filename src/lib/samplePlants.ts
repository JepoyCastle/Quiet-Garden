import { DAY_MS, HOUR_MS } from './gardenRules.ts'
import type { Plant, Slot, Visitor } from './types.ts'

/** Friends who already have a plant. They double as the demo visitors you can switch to. */
export const SAMPLE_FRIENDS = {
  june: { ownerKey: 'friend-june', name: 'Grandma June' },
  theo: { ownerKey: 'friend-theo', name: 'Theo' },
  maya: { ownerKey: 'friend-maya', name: 'Maya' },
  sol: { ownerKey: 'friend-sol', name: 'Uncle Sol' },
  priya: { ownerKey: 'friend-priya', name: 'Priya' },
} satisfies Record<string, Visitor>

interface Sample extends Slot {
  owner: Visitor
  type: Plant['type']
  stage: Plant['stage']
  note: string
  plantedDaysAgo: number
  wateredHoursAgo: number
  wateredBy: Visitor
}

/** Five on the lawn, one in each kind of state, and one to start off every other zone. */
const SAMPLES: Sample[] = [
  {
    zoneId: 'lawn',
    slotIndex: 1,
    owner: SAMPLE_FRIENDS.june,
    type: 'fern',
    stage: 3,
    note: 'Come sit a while.',
    plantedDaysAgo: 40,
    wateredHoursAgo: 52,
    wateredBy: SAMPLE_FRIENDS.maya,
  },
  {
    zoneId: 'lawn',
    slotIndex: 5,
    owner: SAMPLE_FRIENDS.theo,
    type: 'succulent',
    stage: 2,
    note: 'Low effort, like me.',
    plantedDaysAgo: 21,
    wateredHoursAgo: 6 * 24,
    wateredBy: SAMPLE_FRIENDS.theo,
  },
  {
    zoneId: 'lawn',
    slotIndex: 9,
    owner: SAMPLE_FRIENDS.maya,
    type: 'wildflower',
    stage: 3,
    note: 'Seeds from the lake trip!',
    plantedDaysAgo: 12,
    wateredHoursAgo: 3,
    wateredBy: SAMPLE_FRIENDS.june,
  },
  {
    zoneId: 'lawn',
    slotIndex: 12,
    owner: SAMPLE_FRIENDS.sol,
    type: 'mushroom',
    stage: 3,
    note: 'Better in the rain.',
    plantedDaysAgo: 18,
    wateredHoursAgo: 4 * 24,
    wateredBy: SAMPLE_FRIENDS.sol,
  },
  {
    zoneId: 'lawn',
    slotIndex: 16,
    owner: SAMPLE_FRIENDS.priya,
    type: 'wildflower',
    stage: 2,
    note: 'Back from travelling soon.',
    plantedDaysAgo: 25,
    wateredHoursAgo: 9 * 24,
    wateredBy: SAMPLE_FRIENDS.theo,
  },
  {
    zoneId: 'pond',
    slotIndex: 3,
    owner: SAMPLE_FRIENDS.maya,
    type: 'waterlily',
    stage: 3,
    note: 'The koi nap under this one.',
    plantedDaysAgo: 30,
    wateredHoursAgo: 4 * 24,
    wateredBy: SAMPLE_FRIENDS.priya,
  },
  {
    zoneId: 'pergola',
    slotIndex: 2,
    owner: SAMPLE_FRIENDS.june,
    type: 'orchid',
    stage: 3,
    note: 'A cutting from my windowsill.',
    plantedDaysAgo: 60,
    wateredHoursAgo: 5 * 24,
    wateredBy: SAMPLE_FRIENDS.june,
  },
  {
    zoneId: 'hydroponics',
    slotIndex: 4,
    owner: SAMPLE_FRIENDS.theo,
    type: 'chili',
    stage: 3,
    note: 'Take one. Careful, they bite.',
    plantedDaysAgo: 16,
    wateredHoursAgo: 20,
    wateredBy: SAMPLE_FRIENDS.sol,
  },
  {
    zoneId: 'orchard',
    slotIndex: 4,
    owner: SAMPLE_FRIENDS.sol,
    type: 'mango_tree',
    stage: 2,
    note: 'Shade for next summer.',
    plantedDaysAgo: 33,
    wateredHoursAgo: 3 * 24,
    wateredBy: SAMPLE_FRIENDS.maya,
  },
]

export function createSamplePlants(now: number): Plant[] {
  return SAMPLES.map((sample, index) => ({
    // Different after every new start, so nothing from the garden before is taken for this one.
    id: `sample-${index + 1}-${now.toString(36)}`,
    zoneId: sample.zoneId,
    slotIndex: sample.slotIndex,
    ownerKey: sample.owner.ownerKey,
    ownerName: sample.owner.name,
    type: sample.type,
    note: sample.note,
    stage: sample.stage,
    plantedAt: now - sample.plantedDaysAgo * DAY_MS,
    lastGrewAt: now - sample.wateredHoursAgo * HOUR_MS,
    growthBanked: false,
    lastWateredAt: now - sample.wateredHoursAgo * HOUR_MS,
    lastWateredByKey: sample.wateredBy.ownerKey,
    lastWateredByName: sample.wateredBy.name,
  }))
}
