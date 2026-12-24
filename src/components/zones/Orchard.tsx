import { LAYOUTS } from '../../lib/layouts/index.ts'
import type { Point } from '../ground/shapes.ts'
import { DugRing } from './orchard/DugRing.tsx'
import { Fence } from './orchard/Fence.tsx'
import { Boulders, FruitBasket, OldTree } from './orchard/Harvest.tsx'
import { Hills } from './orchard/Hills.tsx'
import { Hillside } from './orchard/Hillside.tsx'
import { bandSteps, landOf } from './orchard/land.ts'
import { HILL } from './orchard/palette.ts'
import type { BandProps, GroundProps, ZoneScene } from './types.ts'

/** Hills, a fence along the crest, and the slope in broad grassy steps with room for trees. */
function Ground({ layout, extended }: GroundProps) {
  const { width, crest, steps, tree, basket, boulders } = landOf(layout, extended)
  const [first, ...others] = steps
  const fence = crest.map(([x, y]): Point => [x, y + 20])
  return (
    <>
      <Hills width={width} crest={crest} />
      {first && <Hillside width={width} step={first} crest={crest} />}
      <Fence line={fence} seed={width + 3} gap={first?.stones[0]?.[0]} />
      <OldTree {...tree} />
      {others.map((step) => (
        <Hillside key={step.top} width={width} step={step} />
      ))}
      <Boulders at={boulders} />
      <FruitBasket at={basket} />
    </>
  )
}

/** One more step down the hill (two in portrait). */
function Band({ layout, index, last }: BandProps) {
  const { width } = LAYOUTS.orchard[layout]
  return bandSteps(layout, index, last).map((step) => <Hillside key={step.top} width={width} step={step} />)
}

export const ORCHARD: ZoneScene = { backdrop: HILL.grass.base, Ground, Band, Marker: DugRing }
