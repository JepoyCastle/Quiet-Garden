import type { GrowthStage, PlantType, ZoneId } from '../../lib/types.ts'
import { containerFor, homeContainer } from './containers/index.ts'

/** How far down its 240 units high sheet each drawing begins, by stage, in its home container. */
const TOPS: Record<PlantType, Record<GrowthStage, number>> = {
  fern: [152, 128, 100, 43],
  succulent: [163, 168, 153, 75],
  wildflower: [136, 112, 53, 30],
  mushroom: [160, 147, 125, 85],
  sunflower: [152, 128, 78, 28],
  daisy: [154, 157, 96, 75],
  waterlily: [166, 169, 156, 149],
  orchid: [153, 157, 73, 20],
  tomato: [154, 128, 55, 10],
  eggplant: [154, 131, 80, 36],
  chili: [154, 135, 91, 59],
  kangkong: [145, 114, 64, 18],
  calamansi: [184, 114, 63, 14],
  strawberry: [154, 138, 120, 99],
  mango_tree: [184, 132, 70, 17],
  cherry_blossom: [174, 113, 79, 12],
}

/** Where the plant's highest leaf or flower is on the sheet, in whatever it grows in here. */
export function topOf(type: PlantType, stage: GrowthStage, zone: ZoneId): number {
  return TOPS[type][stage] + containerFor(type, zone).soil[1] - homeContainer(type).soil[1]
}
