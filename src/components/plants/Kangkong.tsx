import { memo } from 'react'
import type { PlantMood } from '../../lib/types.ts'
import { NET_CUP_JAR } from './containers/vegetables.tsx'
import { bentPlace, blob, leafOutline, leafSun, stalkPath, sunnySide } from './cutouts.ts'
import type { LeafEdge } from './cutouts.ts'
import { closedPath, cos, growSpine, leafPath, mix, ribbonPath, sin } from './geometry.ts'
import type { Point, SpinePoint } from './geometry.ts'
import { Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, PlantArtProps, Shape } from './parts.tsx'
import './Kangkong.css'

const SOIL = NET_CUP_JAR.soil
const [soilX, soilY] = SOIL

/** Upright and eager after water; asleep the leaves fold down along their stems. */
const POSTURE: Record<
  PlantMood,
  { lean: number; spread: number; nod: number; reach: number; plump: number; droop: number }
> = {
  fresh: { lean: 1, spread: 42, nod: 0, reach: 1.03, plump: 1.08, droop: 18 },
  settled: { lean: 1, spread: 52, nod: 8, reach: 1, plump: 1, droop: 38 },
  dormant: { lean: 0.55, spread: 92, nod: 58, reach: 0.94, plump: 0.74, droop: 58 },
}

/** An arrowhead with soft lobes that reach back past the stalk, then a long blade. */
const ARROW: LeafEdge = [
  [-0.08, 0.3],
  [-0.17, 0.62],
  [-0.16, 1.16],
  [0.08, 1],
  [0.36, 1.02],
  [0.62, 0.6],
  [0.84, 0.26],
]

interface Shoot {
  /** Offset of its foot from the middle of the soil. */
  foot: number
  heading: number
  length: number
  leaf: number
  layer: 0 | 1 | 2
  flower?: true
}

const YOUNG_SHOOTS: readonly Shoot[] = [
  { foot: 5, heading: 13, length: 80, leaf: 42, layer: 0 },
  { foot: -8, heading: -18, length: 74, leaf: 41, layer: 0 },
  { foot: 13, heading: 33, length: 56, leaf: 37, layer: 1 },
  { foot: -14, heading: -38, length: 51, leaf: 36, layer: 1 },
  { foot: -1, heading: -4, length: 52, leaf: 39, layer: 2 },
]

const FULL_SHOOTS: readonly Shoot[] = [
  { foot: 1, heading: 2, length: 117, leaf: 48, layer: 0 },
  { foot: 11, heading: 17, length: 108, leaf: 47, layer: 0 },
  { foot: -11, heading: -18, length: 110, leaf: 47, layer: 0 },
  { foot: 18, heading: 35, length: 78, leaf: 42, layer: 1 },
  { foot: -18, heading: -37, length: 76, leaf: 42, layer: 1 },
  { foot: 7, heading: 10, length: 84, leaf: 45, layer: 1, flower: true },
  { foot: -7, heading: -11, length: 74, leaf: 45, layer: 2, flower: true },
  { foot: 15, heading: 28, length: 46, leaf: 38, layer: 2 },
  { foot: -14, heading: -33, length: 42, leaf: 37, layer: 2 },
]

function shootSpine({ foot, heading, length }: Shoot, mood: PlantMood): SpinePoint[] {
  const { lean, nod } = POSTURE[mood]
  const side = heading < 0 ? -1 : 1
  return growSpine(
    [soilX + foot, soilY + Math.abs(foot) * 0.1],
    heading * lean,
    length * { fresh: 1.03, settled: 1, dormant: 0.94 }[mood],
    (t) => -heading * lean * 0.5 * t + side * nod * t ** 3,
    10,
  )
}

/** One arrow-shaped leaf on its own thin stalk, bending over by `droop` degrees on the way. */
function arrow(at: Point, heading: number, length: number, plump: number, droop: number, stalk: number) {
  const foot: Point = [at[0] + sin(heading) * stalk, at[1] - cos(heading) * stalk]
  const bend = (heading < 0 ? -1 : 1) * (4 + droop * Math.abs(sin(heading)))
  const place = bentPlace(foot, heading, length, bend)
  const width = length * 0.26 * plump
  return {
    blade: leafOutline(place, ARROW, width),
    sun: leafSun(place, width, sunnySide(heading + bend * 0.4)),
    rib: leafPath(at, place(0.06, 0), 2.6) + stalkPath(place, 0.9, 0.4, 0.88),
  }
}

/** A hollow stem with joints, a leaf at every joint and one at the tip. */
function drawShoot(shoot: Shoot, mood: PlantMood): Shape[] {
  const { spread, reach, plump, droop } = POSTURE[mood]
  const spine = shootSpine(shoot, mood)
  const tip = spine[10]!
  const far = shoot.layer === 0
  const joints = shoot.length > 60 ? [4, 6, 8] : [5, 8]
  const first = shoot.heading < 0 ? -1 : 1
  const leaves = joints.map((step, index) => {
    const { at, heading } = spine[step]!
    const side = index % 2 ? -first : first
    const length = shoot.leaf * (0.9 - index * 0.06) * reach
    return arrow(at, heading + side * spread, length, plump, droop, 6)
  })
  const top = arrow(tip.at, tip.heading, shoot.leaf * reach, plump, droop, 3)
  const outline = spine.filter((_, index) => index % 2 === 0)
  const across = (step: number) => {
    const { at: [x, y], heading } = spine[step]!
    return leafPath(
      [x - cos(heading) * 2.6, y - sin(heading) * 2.6],
      [x + cos(heading) * 2.6, y + sin(heading) * 2.6],
      2.2,
    )
  }
  const paint = (group: readonly ReturnType<typeof arrow>[]): Shape[] => [
    {
      d: group.map(({ blade }) => blade).join(''),
      fill: far ? 'var(--leaf-deep)' : 'var(--leaf)',
      ink: true,
    },
    { d: group.map(({ sun }) => sun).join(''), fill: far ? 'var(--leaf)' : 'var(--leaf-light)' },
    { d: group.map(({ rib }) => rib).join(''), fill: 'var(--stem-deep)' },
  ]
  return [
    ...paint(leaves),
    { d: ribbonPath(outline, (t) => mix(5.4, 3, t)), fill: 'var(--stem)', ink: true },
    {
      d: ribbonPath(
        outline.map((point) => ({ ...point, at: [point.at[0] - 0.8, point.at[1]] as const })),
        (t) => mix(2, 1, t),
      ),
      fill: 'var(--stem-light)',
    },
    { d: [2, ...joints].map(across).join(''), fill: 'var(--stem-deep)' },
    ...paint([top]),
  ]
}

/** A pale morning glory: a soft, faintly five-cornered dish with a mauve throat, on a slim trumpet. */
function drawFlower(shoot: Shoot, mood: PlantMood): Shape[] {
  const { at, heading } = shootSpine(shoot, mood)[7]!
  const side = shoot.heading < 0 ? -1 : 1
  const { open, lean } = {
    fresh: { open: 1.08, lean: 26 },
    settled: { open: 1, lean: 34 },
    dormant: { open: 0.62, lean: 62 },
  }[mood]
  const roll = heading + side * lean
  const middle: Point = [at[0] + sin(roll) * 23, at[1] - cos(roll) * 23]
  const dish = closedPath(
    Array.from({ length: 10 }, (_, corner): Point => {
      const turn = corner * 36 + roll
      const reach = 13.4 * open * (corner % 2 ? 0.92 : 1)
      return [middle[0] + sin(turn) * reach, middle[1] - cos(turn) * reach * 0.86]
    }),
  )
  const rays = [0, 72, 144, 216, 288].map((turn) =>
    leafPath(
      middle,
      [middle[0] + sin(turn + roll) * 10.6 * open, middle[1] - cos(turn + roll) * 9.2 * open],
      3 * open,
    ),
  )
  return [
    {
      d: leafPath(at, [middle[0] + sin(roll) * 3, middle[1] - cos(roll) * 3], 7),
      fill: 'var(--flower-deep)',
      ink: true,
    },
    { d: dish, fill: 'var(--flower)', ink: true },
    { d: rays.join(''), fill: 'var(--flower-light)' },
    { d: blob(...middle, 3.7 * open, 3.2 * open, 481), fill: 'var(--flower-heart)' },
  ]
}

const ROOTED_CUTTING: readonly Shoot[] = [
  { foot: -4, heading: -26, length: 25, leaf: 24, layer: 1 },
  { foot: 2, heading: 6, length: 40, leaf: 29, layer: 2 },
]

/** Kangkong grows from a piece of stem, so it starts as a cutting instead of a seed. */
function drawCutting(mood: PlantMood): Shape[] {
  const { sink, spread } = {
    fresh: { sink: 0, spread: 34 },
    settled: { sink: 1, spread: 44 },
    dormant: { sink: 3, spread: 78 },
  }[mood]
  const spine = growSpine([soilX - 5, soilY + 2 + sink], 12, 29, () => 0, 3)
  const { at, heading } = spine[3]!
  const joint = spine[2]!.at
  const leaves = [
    arrow(joint, heading - spread, 18, 1.1, 24, 3),
    arrow(at, heading + spread * 0.7, 21, 1.1, 24, 2),
  ]
  return [
    { d: leaves.map(({ blade }) => blade).join(''), fill: 'var(--leaf)', ink: true },
    { d: leaves.map(({ sun }) => sun).join(''), fill: 'var(--leaf-light)' },
    { d: ribbonPath(spine, () => 5.6), fill: 'var(--stem)', ink: true },
    {
      d: ribbonPath(
        spine.map((point) => ({ ...point, at: [point.at[0] - 1, point.at[1]] as const })),
        () => 1.8,
      ),
      fill: 'var(--stem-light)',
    },
    { d: blob(...joint, 3, 1.4, 491), fill: 'var(--stem-deep)' },
  ]
}

const LAYERS = [0, 1, 2] as const

export const Kangkong = memo(function Kangkong({ stage, mood }: PlantArtProps) {
  if (stage === 0) {
    return (
      <SeedMound at={SOIL}>
        <Shapes of={drawCutting(mood)} />
        <Dew beads={[[91, 150, 2], [111, 148, 2.1]]} />
      </SeedMound>
    )
  }
  const shoots = [ROOTED_CUTTING, YOUNG_SHOOTS, FULL_SHOOTS][stage - 1]!
  const beads = shoots.map((shoot, index): Bead => {
    const { at: [x, y], heading } = shootSpine(shoot, 'fresh')[10]!
    const reach = shoot.leaf * (0.3 + (index % 3) * 0.12)
    return [x + sin(heading) * reach, y - cos(heading) * reach, 1.8 + (index % 3) * 0.3]
  })
  const flecks = shoots.slice(0, 7).map((shoot): Point => {
    const { at: [x, y], heading } = shootSpine(shoot, 'dormant')[10]!
    return [x + sin(heading) * 12, y - cos(heading) * 12]
  })
  return (
    <>
      {LAYERS.map((layer) => {
        const here = shoots.filter((shoot) => shoot.layer === layer)
        return (
          <Sway key={layer} from={SOIL} layer={layer}>
            {here.map((shoot) => (
              <Shapes key={shoot.heading} of={drawShoot(shoot, mood)} />
            ))}
            {here
              .filter(({ flower }) => flower)
              .map((shoot) => (
                <Shapes key={shoot.heading} of={drawFlower(shoot, mood)} />
              ))}
          </Sway>
        )
      })}
      <Dew beads={beads} />
      <Dust at={flecks} />
    </>
  )
})
