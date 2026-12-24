import { LAYOUTS } from '../../lib/layouts/index.ts'
import { Beds } from '../ground/Beds.tsx'
import { sceneOf } from '../ground/compositions.ts'
import { Gate } from '../ground/Gate.tsx'
import { GroundCover } from '../ground/GroundCover.tsx'
import { Meadow } from '../ground/Meadow.tsx'
import { TONES } from '../ground/palette.ts'
import { Pond } from '../ground/Pond.tsx'
import { Shrubbery } from '../ground/Shrubbery.tsx'
import { SteppingStones } from '../ground/SteppingStones.tsx'
import { StoneWall } from '../ground/StoneWall.tsx'
import { stripOf } from '../ground/strips.ts'
import { WateringCan } from '../ground/WateringCan.tsx'
import { TwigInSoil } from './TwigInSoil.tsx'
import type { BandProps, GroundProps, ZoneScene } from './types.ts'

/** Meadow, wall, lawn, beds, a small pond and the path. */
function Ground({ layout, extended }: GroundProps) {
  const scene = sceneOf(layout, extended)
  return (
    <>
      <Meadow composition={scene} />
      <Shrubbery shrubs={scene.shrubsBehind} />
      <Beds composition={scene} />
      <SteppingStones composition={scene} />
      <StoneWall composition={scene} />
      <Gate at={scene.gate} />
      <Pond {...scene.pond} />
      <GroundCover composition={scene} pond={scene.pond} slots={LAYOUTS.lawn[layout].slots} />
      <Shrubbery shrubs={scene.clumps} />
      <WateringCan at={scene.wateringCan} />
      <Shrubbery shrubs={scene.shrubsAround} />
    </>
  )
}

/** The same garden, one strip farther along the path. */
function Band({ layout, index, last }: BandProps) {
  const strip = stripOf(layout, index, last)
  const { width, height, seed, onward } = strip
  // A strip reaches a little way under the next one, so nothing shows between the two.
  const share = { x: -3300, width: width * 9, height: height + (last ? 1200 : 8) }
  return (
    <>
      <clipPath id={`strip-meadow-${seed}`}>
        <rect {...share} y={onward.from + 2} />
      </clipPath>
      <clipPath id={`strip-lawn-${seed}`}>
        <rect {...share} y={onward.from} />
      </clipPath>
      <Meadow composition={strip} />
      <Beds composition={strip} />
      <SteppingStones composition={strip} />
      <StoneWall composition={strip} />
      <GroundCover composition={strip} slots={LAYOUTS.lawn[layout].band.slots} />
      <Shrubbery shrubs={strip.clumps} />
      <Shrubbery shrubs={strip.shrubsAround} />
    </>
  )
}

export const LAWN: ZoneScene = {
  backdrop: TONES.meadow.base,
  Ground,
  Band,
  Marker: TwigInSoil,
}
