import type { ComponentType } from 'react'
import { PLANT_CATALOG } from '../../../lib/plantCatalog.ts'
import type { PlantType, ZoneId } from '../../../lib/types.ts'
import { HollowLog, LowBowl, SOIL, StonewarePot, TerracottaPot } from '../Pots.tsx'
import { BASIN, FLOATING, HANGING_BASKET, ORCHID_BASKET } from './flowers.tsx'
import { SteppingStone } from './stands.tsx'
import { HALF_BARREL, MOUND } from './trees.tsx'
import type { Container } from './types.ts'
import { GROW_POT, KANGKONG_TUB, NET_CUP_JAR, RAFT, STRAWBERRY_POT } from './vegetables.tsx'

export type { Container } from './types.ts'

/** Some plants live in one thing in the zone they are made for, and in another everywhere else. */
type Choice = Partial<Record<ZoneId, Container>> & { elsewhere: Container }

const CONTAINERS: Record<PlantType, Choice> = {
  fern: {
    elsewhere: { Pot: StonewarePot, soil: SOIL.fern, twine: { left: 56, right: 144, y: 197, sag: 17 } },
  },
  succulent: {
    elsewhere: { Pot: LowBowl, soil: SOIL.succulent, twine: { left: 45, right: 155, y: 211, sag: 19 } },
  },
  wildflower: {
    elsewhere: { Pot: TerracottaPot, soil: SOIL.wildflower, twine: { left: 71, right: 129, y: 189, sag: 12 } },
  },
  mushroom: {
    elsewhere: { Pot: HollowLog, soil: SOIL.mushroom, twine: { left: 51, right: 150, y: 207, sag: 16 } },
  },
  sunflower: { elsewhere: GROW_POT },
  daisy: { elsewhere: GROW_POT },
  waterlily: { pond: FLOATING, elsewhere: BASIN },
  orchid: { pergola: HANGING_BASKET, elsewhere: ORCHID_BASKET },
  tomato: { hydroponics: NET_CUP_JAR, elsewhere: GROW_POT },
  eggplant: { hydroponics: NET_CUP_JAR, elsewhere: GROW_POT },
  chili: { hydroponics: NET_CUP_JAR, elsewhere: GROW_POT },
  kangkong: { hydroponics: NET_CUP_JAR, pond: RAFT, elsewhere: KANGKONG_TUB },
  strawberry: { hydroponics: NET_CUP_JAR, elsewhere: STRAWBERRY_POT },
  calamansi: { orchard: MOUND, elsewhere: HALF_BARREL },
  mango_tree: { orchard: MOUND, elsewhere: HALF_BARREL },
  cherry_blossom: { orchard: MOUND, elsewhere: HALF_BARREL },
}

export function containerFor(type: PlantType, zoneId: ZoneId): Container {
  return CONTAINERS[type][zoneId] ?? CONTAINERS[type].elsewhere
}

/** The container a plant's drawing was made for: the one in the first of its home zones. */
export function homeContainer(type: PlantType): Container {
  return containerFor(type, PLANT_CATALOG[type].homeZones[0])
}

/** Something under the pot where there is no dry ground to stand on. */
export const STANDS: Partial<Record<ZoneId, ComponentType>> = { pond: SteppingStone }
