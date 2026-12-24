import type { GrowthStage, PlantType, ZoneId } from './types.ts'

/** The headings in the "Plant here" picker, in order. */
export const PLANT_GROUPS = [
  'Flowers',
  'Ferns & Friends',
  'Orchids',
  'Pond',
  'Hydroponics & Veggies',
  'Fruits & Trees',
] as const
export type PlantGroup = (typeof PLANT_GROUPS)[number]

export interface CatalogEntry {
  label: string
  group: PlantGroup
  /** One line shown when choosing what to plant. */
  temperament: string
  /** Days without water before the plant nods off. */
  dormantAfterDays: number
  /** How long the just-watered look lasts. */
  freshForDays: number
  /** Where it feels at home, best place first. It may be planted anywhere. */
  homeZones: readonly [ZoneId, ...ZoneId[]]
  /** Ends up with something to pick rather than in bloom. */
  bearsFruit?: boolean
}

export const PLANT_CATALOG: Record<PlantType, CatalogEntry> = {
  sunflower: {
    label: 'Sunflower',
    group: 'Flowers',
    temperament: 'Cheerful. Turns to the light and naps after six dry days.',
    dormantAfterDays: 6,
    freshForDays: 2,
    homeZones: ['lawn'],
  },
  daisy: {
    label: 'Daisy',
    group: 'Flowers',
    temperament: 'Friendly. Folds its petals after a week without water.',
    dormantAfterDays: 7,
    freshForDays: 2,
    homeZones: ['lawn', 'orchard'],
  },
  wildflower: {
    label: 'Wildflower',
    group: 'Flowers',
    temperament: 'Bright after water. Folds up after five dry days.',
    dormantAfterDays: 5,
    freshForDays: 2,
    homeZones: ['lawn', 'orchard'],
  },
  fern: {
    label: 'Fern',
    group: 'Ferns & Friends',
    temperament: 'Patient. Stays green for two weeks between drinks.',
    dormantAfterDays: 14,
    freshForDays: 1,
    homeZones: ['lawn', 'pergola'],
  },
  succulent: {
    label: 'Succulent',
    group: 'Ferns & Friends',
    temperament: 'Easygoing. Happy to be left alone for two weeks.',
    dormantAfterDays: 14,
    freshForDays: 1,
    homeZones: ['lawn'],
  },
  mushroom: {
    label: 'Mushroom',
    group: 'Ferns & Friends',
    temperament: 'Shy. Pops up after water and whenever it rains.',
    dormantAfterDays: 7,
    freshForDays: 1,
    homeZones: ['lawn', 'orchard'],
  },
  orchid: {
    label: 'Orchid',
    group: 'Orchids',
    temperament: 'Unhurried. Content with a little mist every two weeks.',
    dormantAfterDays: 14,
    freshForDays: 2,
    homeZones: ['pergola'],
  },
  waterlily: {
    label: 'Water lily',
    group: 'Pond',
    temperament: 'Calm. Floats along for ten days before it dozes off.',
    dormantAfterDays: 10,
    freshForDays: 2,
    homeZones: ['pond'],
  },
  tomato: {
    label: 'Tomato',
    group: 'Hydroponics & Veggies',
    temperament: 'Thirsty. Likes a drink every five days.',
    dormantAfterDays: 5,
    freshForDays: 1,
    homeZones: ['hydroponics'],
    bearsFruit: true,
  },
  eggplant: {
    label: 'Eggplant',
    group: 'Hydroponics & Veggies',
    temperament: 'Steady. Rests its big leaves after six dry days.',
    dormantAfterDays: 6,
    freshForDays: 1,
    homeZones: ['hydroponics'],
    bearsFruit: true,
  },
  chili: {
    label: 'Chili',
    group: 'Hydroponics & Veggies',
    temperament: 'Small and spirited. Fine for a week between drinks.',
    dormantAfterDays: 7,
    freshForDays: 1,
    homeZones: ['hydroponics'],
    bearsFruit: true,
  },
  kangkong: {
    label: 'Kangkong',
    group: 'Hydroponics & Veggies',
    temperament: 'Quick and leafy. Loves wet feet, so water it often.',
    dormantAfterDays: 5,
    freshForDays: 1,
    homeZones: ['hydroponics', 'pond'],
    bearsFruit: true,
  },
  calamansi: {
    label: 'Calamansi',
    group: 'Fruits & Trees',
    temperament: 'Sunny. Holds on to its little fruit for ten dry days.',
    dormantAfterDays: 10,
    freshForDays: 1,
    homeZones: ['orchard'],
    bearsFruit: true,
  },
  strawberry: {
    label: 'Strawberry',
    group: 'Fruits & Trees',
    temperament: 'Sweet and low. Tucks itself in after six dry days.',
    dormantAfterDays: 6,
    freshForDays: 1,
    homeZones: ['orchard', 'hydroponics'],
    bearsFruit: true,
  },
  mango_tree: {
    label: 'Mango tree',
    group: 'Fruits & Trees',
    temperament: 'Generous. Deep roots carry it through two dry weeks.',
    dormantAfterDays: 14,
    freshForDays: 1,
    homeZones: ['orchard'],
    bearsFruit: true,
  },
  cherry_blossom: {
    label: 'Cherry blossom',
    group: 'Fruits & Trees',
    temperament: 'Gentle. Rests its branches after two dry weeks.',
    dormantAfterDays: 14,
    freshForDays: 2,
    homeZones: ['orchard'],
  },
}

export function stageLabel(type: PlantType, stage: GrowthStage): string {
  if (stage === 0) return 'Seed'
  if (stage === 1) return 'Sprout'
  if (stage === 2) return 'Growing'
  return PLANT_CATALOG[type].bearsFruit ? 'Ready to harvest' : 'Full bloom'
}

export function isAtHome(type: PlantType, zoneId: ZoneId): boolean {
  return PLANT_CATALOG[type].homeZones.includes(zoneId)
}
