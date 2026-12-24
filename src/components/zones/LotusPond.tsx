import { TONES } from '../ground/palette.ts'
import { between, scatter, seededRandom } from '../ground/shapes.ts'
import type { Point } from '../ground/shapes.ts'
import { Shrubbery } from '../ground/Shrubbery.tsx'
import { LAYOUTS } from '../../lib/layouts/index.ts'
import { Bridge } from './pond/Bridge.tsx'
import { POND_COMPOSITIONS } from './pond/compositions.ts'
import { Edging } from './pond/Edging.tsx'
import { Grass } from './pond/Grass.tsx'
import { LilyPads } from './pond/LilyPads.tsx'
import { PadRing } from './pond/PadRing.tsx'
import { Stones } from './pond/Stones.tsx'
import { Stream } from './pond/Stream.tsx'
import { bandStretch, sceneStretch } from './pond/stretch.ts'
import { POND_TONES } from './pond/tones.ts'
import { Water } from './pond/Water.tsx'
import { WaterPlants } from './pond/WaterPlants.tsx'
import type { Clump } from './pond/WaterPlants.tsx'
import type { BandProps, GroundProps, ZoneScene } from './types.ts'

/** Half the width of the brook where it runs out under the bridge. */
const MOUTH = 74

/** A large pond seen from a little above, fed by a brook that comes in under an old bridge. */
function Ground({ layout, extended }: GroundProps) {
  const stretch = sceneStretch(layout, extended)
  const { seed } = stretch
  const composition = POND_COMPOSITIONS[layout]
  const { bridge, brook, lights, depths, rocks, soft, behind, shrubs } = composition
  // The corners of the near bank are only there while the pond ends here.
  const inFront = composition.inFront.filter(({ at }) => !extended || at[1] < stretch.height - 90)
  const underBridge = ([x, y]: Point) => Math.abs(x - bridge[0]) < MOUTH && y < bridge[1] + 30
  return (
    <>
      <Grass stretch={stretch} />
      <Stream course={brook} mouth={MOUTH} seed={seed} />
      <Shrubbery shrubs={shrubs} />
      <Water
        stretch={stretch}
        lights={lights}
        depths={depths}
        mirrored={[
          [bridge[0], bridge[1] + 4, 132],
          ...behind.map(({ at: [x, y], reach }) => [x, y + 26, reach * 1.1] as const),
        ]}
      />
      <WaterPlants clumps={behind} seed={seed} />
      <Edging stretch={stretch} soft={soft} isMouth={underBridge} />
      <Bridge at={bridge} />
      <Stones stones={rocks} seed={seed + 97} />
      <WaterPlants clumps={inFront} seed={seed + 5} />
    </>
  )
}

/** The pond simply goes on. */
function Band({ layout, index, last }: BandProps) {
  const stretch = bandStretch(layout, index, last)
  const { width, height, seed, crossings } = stretch
  const [left, right] = crossings
  const random = seededRandom(seed)
  const sky = { left: 110, top: 80, right: width - 110, bottom: height - 90 }
  const lights = scatter(random, sky, layout === 'wide' ? 2 : 3, 300, () => true)
    .map((at) => ({ at, reach: between(random, 90, 150) }))
  const clumps = stretch.headlands.map(([x, y], side): Clump => {
    const at: Point = [x + (side ? 20 : -20), y + 10]
    return (side + index) % 2
      ? { at, reach: 28, tall: 66, kind: 'iris' }
      : { at, reach: 28, tall: 84, kind: 'reed' }
  })
  // What the banks and the water look like above the seam is up to the stretch above.
  const clip = `lotus-pond-band-${seed}`
  return (
    <>
      <clipPath id={clip}>
        <rect x={-width * 3} y={stretch.top} width={width * 7} height={stretch.bottom - stretch.top + 3000} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <Grass stretch={stretch} />
        <Water stretch={stretch} lights={lights} />
      </g>
      {/* The layers of the water meet the seam one by one, which would leave a hairline. */}
      <rect x={left + 18} y={-3} width={right - left - 20} height={6} fill={POND_TONES.water.base} />
      <Edging stretch={stretch} soft={stretch.headlands.map(([x, y]) => [x, y, 54])} />
      <WaterPlants clumps={clumps} seed={seed} />
    </>
  )
}

/** The wild lily pads lie over the koi. */
function GroundPads({ layout, extended }: GroundProps) {
  const { water, seed } = sceneStretch(layout, extended)
  return <LilyPads clusters={POND_COMPOSITIONS[layout].pads} water={water} seed={seed} />
}

function BandPads({ layout, index, last }: BandProps) {
  const { width, height, water, seed } = bandStretch(layout, index, last)
  const { slots } = LAYOUTS.pond[layout].band
  const open = { left: 110, top: 40, right: width - 110, bottom: height - 70 }
  const clear = ([x, y]: Point) =>
    slots.every(([slotX, slotY]) => Math.hypot((x - slotX) / 160, (y - slotY) / 88) > 1)
  const count = Math.round((width * height) / 110000)
  const clusters = scatter(seededRandom(seed), open, count, 220, clear).map((at) => ({ at, count: 3 }))
  return <LilyPads clusters={clusters} water={water} seed={seed} />
}

export const POND: ZoneScene = {
  backdrop: TONES.meadow.base,
  Ground,
  Band,
  afloat: { Ground: GroundPads, Band: BandPads },
  Marker: PadRing,
}
