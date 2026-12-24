import { memo } from 'react'
import type { PlantMood } from '../../lib/types.ts'
import { STRAWBERRY_POT } from './containers/vegetables.tsx'
import {
  bentPlace,
  blob,
  curvePath,
  leafOutline,
  leafSun,
  stalkPath,
  sunnySide,
} from './cutouts.ts'
import type { LeafEdge, Place } from './cutouts.ts'
import { closedPath, cos, growSpine, leafPath, ribbonPath, sin } from './geometry.ts'
import type { Point } from './geometry.ts'
import { Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, PlantArtProps, Shape } from './parts.tsx'
import './Strawberry.css'

const SOIL = STRAWBERRY_POT.soil
const [soilX, soilY] = SOIL

/** Leaves open flat after water. Asleep they sink onto the rim and the leaflets close up. */
const POSTURE: Record<PlantMood, { sink: number; spread: number; plump: number; reach: number }> = {
  fresh: { sink: -6, spread: 84, plump: 1.06, reach: 1.05 },
  settled: { sink: 4, spread: 78, plump: 1, reach: 1 },
  dormant: { sink: 26, spread: 48, plump: 0.74, reach: 0.92 },
}

/** A rounded leaflet with small teeth toward the end. */
const LEAFLET: LeafEdge = [
  [0.1, 0.62],
  [0.36, 0.8],
  [0.48, 1.12],
  [0.6, 0.88],
  [0.74, 1.12],
  [0.8, 0.68],
  [0.95, 0.76],
  [0.95, 0.34],
  [1.06, 0.26],
]

interface LeafSpec {
  heading: number
  /** Length of the stalk; long ones arch over the rim. */
  stalk: number
  arch: number
  size: number
  far?: true
}

/** Offsets from the middle of the soil; berries hang straight down. */
interface BerrySpec {
  at: Point
  size: number
  lean: number
}

interface Clump {
  leaves: readonly LeafSpec[]
  berries: readonly BerrySpec[]
  flowers: readonly Point[]
}

const YOUNG_CLUMP: Clump = {
  leaves: [
    { heading: -34, stalk: 40, arch: -18, size: 23, far: true },
    { heading: 30, stalk: 44, arch: 16, size: 23, far: true },
    { heading: -2, stalk: 36, arch: -4, size: 24 },
    { heading: -66, stalk: 32, arch: -34, size: 22 },
    { heading: 66, stalk: 32, arch: 34, size: 22 },
  ],
  berries: [{ at: [23, 5], size: 14, lean: -4 }],
  flowers: [[-18, -44], [17, -54], [-21, -6]],
}

const FULL_CLUMP: Clump = {
  leaves: [
    { heading: -24, stalk: 60, arch: -18, size: 27, far: true },
    { heading: 22, stalk: 64, arch: 16, size: 27, far: true },
    { heading: -54, stalk: 58, arch: -30, size: 26, far: true },
    { heading: 54, stalk: 58, arch: 30, size: 26, far: true },
    { heading: -2, stalk: 48, arch: 4, size: 28 },
    { heading: -76, stalk: 44, arch: -40, size: 25 },
    { heading: 70, stalk: 40, arch: 24, size: 23 },
    { heading: -36, stalk: 28, arch: -12, size: 24 },
    { heading: 34, stalk: 27, arch: 14, size: 24 },
  ],
  berries: [
    { at: [-3, -9], size: 20, lean: 3 },
    { at: [-31, 0], size: 21, lean: 8 },
    { at: [31, 3], size: 24, lean: -7 },
    { at: [-15, 9], size: 25, lean: 4 },
    { at: [11, 5], size: 20, lean: -3 },
  ],
  flowers: [[-15, -67], [22, -75]],
}

/** The stalk of a leaf, and which way its end points. */
function stalkOf(leaf: LeafSpec, mood: PlantMood): { place: Place; end: number } {
  const { sink, reach } = POSTURE[mood]
  const bend = leaf.arch + (leaf.heading < 0 ? -1 : 1) * sink
  const foot: Point = [soilX + sin(leaf.heading) * 8, soilY]
  // It sets off a little steeper than it would on an even arch, so that the arch sits near the end.
  const start = leaf.heading - bend * 0.16
  return { place: bentPlace(foot, start, leaf.stalk * reach, bend * 1.16), end: leaf.heading + bend }
}

/** Three leaflets that meet in one point: the middle one ahead, the others to the sides. */
function trefoil(at: Point, heading: number, size: number, mood: PlantMood, far = false): Shape[] {
  const { spread, plump } = POSTURE[mood]
  const width = size * 0.46 * plump
  const leaflets = [-spread, spread, 0].map((turn) => {
    const direction = heading + turn
    const place = bentPlace(at, direction, size * (turn === 0 ? 1.08 : 1), 0)
    /** A thin V across the midline. */
    const veins = (size < 12 ? [] : far ? [0.36] : [0.26, 0.5]).map((along) =>
      curvePath([
        place(along + 0.24, -width * 0.66),
        place(along + 0.08, -width * 0.2),
        place(along, 0),
        place(along + 0.08, width * 0.2),
        place(along + 0.24, width * 0.66),
        place(along + 0.13, width * 0.2),
        place(along + 0.07, 0),
        place(along + 0.13, -width * 0.2),
      ]),
    )
    return {
      blade: leafOutline(place, LEAFLET, width),
      sun: leafSun(place, width, sunnySide(direction)),
      veins: leafPath(at, place(0.88, 0), 1.7) + veins.join(''),
    }
  })
  return [
    {
      d: leaflets.map(({ blade }) => blade).join(''),
      fill: far ? 'var(--leaf-deep)' : 'var(--leaf)',
      ink: true,
    },
    { d: leaflets.map(({ sun }) => sun).join(''), fill: far ? 'var(--leaf)' : 'var(--leaf-light)' },
    { d: leaflets.map(({ veins }) => veins).join(''), fill: far ? 'var(--leaf-shade)' : 'var(--leaf-deep)' },
  ]
}

function drawLeaf(leaf: LeafSpec, mood: PlantMood): Shape[] {
  const { place, end } = stalkOf(leaf, mood)
  return [
    { d: stalkPath(place, 1.8, 1.1), fill: 'var(--stalk)', ink: true },
    ...trefoil(place(1, 0), end, leaf.size, mood, leaf.far),
  ]
}

/** Half the width of a berry from its shoulders to the tip, as a part of its length. */
const BERRY = [
  [0, 0.28],
  [0.2, 0.48],
  [0.5, 0.42],
  [0.8, 0.25],
  [0.99, 0.08],
] as const
/** Seeds: how far down, and how far to the side. */
const PIPS = [
  [0.24, -0.6],
  [0.24, 0.02],
  [0.25, 0.62],
  [0.42, -0.34],
  [0.42, 0.32],
  [0.6, -0.6],
  [0.6, 0],
  [0.6, 0.58],
  [0.78, -0.24],
  [0.78, 0.3],
] as const

function drawBerry({ at: [dx, dy], size, lean }: BerrySpec, ripe: boolean): Shape[] {
  const cap: Point = [soilX + dx, soilY + dy]
  /** It hangs, so its right side is on the left of the page. */
  const place = bentPlace(cap, 180 + lean, size, 0)
  const side = (hand: 1 | -1) => BERRY.map(([along, half]) => place(along, half * size * hand))
  const color = ripe ? 'berry' : 'green'
  const pip = size * 0.045
  const pips = PIPS.map(([down, across]) => {
    const x = across * size * 0.42 * (1.15 - down * 0.75)
    return curvePath([
      place(down - 0.05, x),
      place(down + 0.01, x + pip * 1.3),
      place(down + 0.06, x),
      place(down + 0.01, x - pip * 1.3),
    ])
  })
  const leaves = Array.from({ length: 12 }, (_, index): Point => {
    const turn = index * 30 + lean
    const reach = size * (index % 2 ? 0.14 : 0.5)
    return [cap[0] + cos(turn) * reach, cap[1] + sin(turn) * reach * 0.5]
  })
  return [
    { d: closedPath([...side(1), ...side(-1).reverse()]), fill: `var(--${color})`, ink: true },
    {
      d: curvePath([
        place(0.1, -size * 0.36),
        place(0.44, -size * 0.6),
        place(0.98, -size * 0.02),
        place(0.5, -size * 0.18),
      ]),
      fill: `var(--${color}-deep)`,
    },
    {
      d: curvePath([
        place(0.16, size * 0.18),
        place(0.36, size * 0.52),
        place(0.66, size * 0.18),
        place(0.4, size * 0.14),
      ]),
      fill: `var(--${color}-light)`,
    },
    { d: pips.join(''), fill: 'var(--pip)' },
    { d: curvePath(leaves), fill: 'var(--calyx)', ink: true },
  ]
}

/** Thin stalks from the heart of the plant out over the rim, one for each berry. */
function drawTrusses(berries: readonly BerrySpec[]): Shape {
  return {
    d: berries
      .map(({ at: [dx, dy] }) =>
        leafPath([soilX + dx * 0.2, soilY - 8], [soilX + dx, soilY + dy], 3.6, dx > 0 ? -7 : 7),
      )
      .join(''),
    fill: 'var(--stalk)',
    ink: true,
  }
}

function drawFlower([dx, dy]: Point, mood: PlantMood, seed: number): Shape[] {
  const open = { fresh: 1.1, settled: 1, dormant: 0.72 }[mood]
  const [x, y] = [soilX + dx, soilY + dy + (mood === 'dormant' ? 5 : 0)]
  const petals = [0, 72, 144, 216, 288]
    .map((turn) => {
      const [px, py] = [x + sin(turn + 8) * 5.6 * open, y - cos(turn + 8) * 5 * open]
      return blob(px, py, 4.9 * open, 4.5 * open, seed + turn, 0.1)
    })
    .join('')
  return [
    { d: petals, fill: 'var(--flower)', ink: true },
    {
      d: [36, 108, 180, 252, 324]
        .map((turn) =>
          leafPath([x, y], [x + sin(turn + 8) * 7.6 * open, y - cos(turn + 8) * 6.8 * open], 1.5 * open),
        )
        .join(''),
      fill: 'var(--flower-deep)',
    },
    { d: blob(x, y, 3.5 * open, 3.2 * open, seed + 1, 0.1), fill: 'var(--flower-heart)' },
  ]
}

/** Upright stalks for the flowers that stand above the leaves. */
function drawFlowerStalks(flowers: readonly Point[]): Shape {
  return {
    d: flowers
      .map(([dx, dy]) =>
        leafPath([soilX + dx * 0.3, soilY - 2], [soilX + dx, soilY + dy], 3.4, dx > 0 ? -3 : 3),
      )
      .join(''),
    fill: 'var(--stalk)',
    ink: true,
  }
}

/** A long thin shoot over the edge, with a baby plant at the end. */
function drawRunner(mood: PlantMood): Shape[] {
  const sag = { fresh: -4, settled: 0, dormant: 6 }[mood]
  const spine = growSpine([soilX + 12, soilY - 4], 43, 93, (t) => (138 + sag) * t, 5)
  const end = spine[5]!.at
  return [
    { d: ribbonPath(spine, () => 2.4), fill: 'var(--runner)', ink: true },
    ...trefoil([end[0] - 1, end[1] + 1], -152, 10.5, mood),
    ...trefoil([end[0] + 1, end[1]], 128, 11.5, mood),
  ]
}

function drawSprout(mood: PlantMood): Shape[] {
  const leaves: LeafSpec[] = [
    { heading: -44, stalk: 22, arch: -14, size: 13 },
    { heading: 46, stalk: 23, arch: 16, size: 13 },
    { heading: 2, stalk: 29, arch: 4, size: 15.5 },
  ]
  return leaves.flatMap((leaf) => drawLeaf(leaf, mood))
}

/** Tiny golden seeds, shaped like drops. */
function drawSeeds(mood: PlantMood): Shape[] {
  const sink = { fresh: 0, settled: 0.7, dormant: 2.4 }[mood]
  return (
    [
      [-10, -5, -34, 14],
      [10, -5, 32, 14],
      [0, -8, -3, 17],
    ] as const
  ).flatMap(([dx, dy, heading, length]): Shape[] => {
    const base: Point = [soilX + dx, soilY + dy + sink]
    const tip: Point = [base[0] + sin(heading) * length, base[1] - cos(heading) * length]
    return [
      { d: leafPath(base, tip, length * 0.72), fill: 'var(--seed)', ink: true },
      { d: leafPath(base, tip, length * 0.24, -length * 0.1), fill: 'var(--seed-light)' },
    ]
  })
}

export const Strawberry = memo(function Strawberry({ stage, mood }: PlantArtProps) {
  if (stage === 0) {
    return (
      <SeedMound at={SOIL}>
        <Shapes of={drawSeeds(mood)} />
        <Dew beads={[[103, 163, 2.1], [87, 173, 1.8]]} />
      </SeedMound>
    )
  }
  if (stage === 1) {
    return (
      <Sway from={SOIL}>
        <Shapes of={drawSprout(mood)} />
        <Dew beads={[[98, 146, 2.1], [80, 160, 1.9], [122, 158, 1.9]]} />
        <Dust at={[[98, 152], [84, 166], [117, 166]]} />
      </Sway>
    )
  }
  const clump = stage === 2 ? YOUNG_CLUMP : FULL_CLUMP
  const tips = (pose: PlantMood) =>
    clump.leaves.map((leaf): Point => {
      const { place, end } = stalkOf(leaf, pose)
      const [x, y] = place(1, 0)
      return [x + sin(end) * leaf.size * 0.6, y - cos(end) * leaf.size * 0.6]
    })
  const leaves = (far: boolean) =>
    clump.leaves
      .filter((leaf) => Boolean(leaf.far) === far)
      .map((leaf) => <Shapes key={leaf.heading} of={drawLeaf(leaf, mood)} />)
  return (
    <>
      <Sway from={SOIL} layer={0} stiff>
        {leaves(true)}
        <Shapes of={[drawFlowerStalks(clump.flowers.filter(([, dy]) => dy < -20))]} />
      </Sway>
      <Sway from={SOIL} layer={1} stiff>
        {leaves(false)}
        {stage === 3 && <Shapes of={drawRunner(mood)} />}
        {clump.flowers.map((flower, index) => (
          <Shapes key={index} of={drawFlower(flower, mood, 501 + index * 7)} />
        ))}
        <Shapes of={[drawTrusses(clump.berries)]} />
        {clump.berries.map((berry, index) => (
          <Shapes key={index} of={drawBerry(berry, stage === 3)} />
        ))}
        <Dew beads={tips('fresh').map(([x, y], index): Bead => [x, y, 1.8 + (index % 3) * 0.35])} />
        <Dust at={tips('dormant')} />
      </Sway>
    </>
  )
})
