import type { ComponentType } from 'react'
import type { PlantType } from '../../lib/types.ts'
import { Calamansi } from './Calamansi.tsx'
import { CherryBlossom } from './CherryBlossom.tsx'
import { Chili } from './Chili.tsx'
import { Daisy } from './Daisy.tsx'
import { Eggplant } from './Eggplant.tsx'
import { Fern } from './Fern.tsx'
import { Kangkong } from './Kangkong.tsx'
import { MangoTree } from './MangoTree.tsx'
import { Mushroom } from './Mushroom.tsx'
import { Orchid } from './Orchid.tsx'
import { Strawberry } from './Strawberry.tsx'
import { Succulent } from './Succulent.tsx'
import { Sunflower } from './Sunflower.tsx'
import { Tomato } from './Tomato.tsx'
import { WaterLily } from './WaterLily.tsx'
import { Wildflower } from './Wildflower.tsx'
import type { PlantArtProps } from './parts.tsx'

export const PLANT_ART: Record<PlantType, ComponentType<PlantArtProps>> = {
  calamansi: Calamansi,
  cherry_blossom: CherryBlossom,
  chili: Chili,
  daisy: Daisy,
  eggplant: Eggplant,
  fern: Fern,
  kangkong: Kangkong,
  mango_tree: MangoTree,
  mushroom: Mushroom,
  orchid: Orchid,
  strawberry: Strawberry,
  succulent: Succulent,
  sunflower: Sunflower,
  tomato: Tomato,
  waterlily: WaterLily,
  wildflower: Wildflower,
}
