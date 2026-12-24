import { memo } from 'react'
import type { PlantMood } from '../../lib/types.ts'
import { NET_CUP_JAR } from './containers/vegetables.tsx'
import {
  bentPlace,
  blob,
  curvePath,
  leafOutline,
  leafSun,
  stalkPath,
  sunnySide,
} from './cutouts.ts'
import type { LeafEdge } from './cutouts.ts'
import { closedPath, cos, growSpine, leafPath, mix, ribbonPath, sin } from './geometry.ts'
import type { Point, SpinePoint } from './geometry.ts'
import { Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, PlantArtProps, Shape } from './parts.tsx'
import './Eggplant.css'

const SOIL = NET_CUP_JAR.soil
const [soilX, soilY] = SOIL

/** The big leaves rise after water; asleep they hang down along the stem like closed umbrellas. */
const POSTURE: Record<PlantMood, { lower: number; droop: number; reach: number; plump: number }> = {
  fresh: { lower: -9, droop: 24, reach: 1.04, plump: 1.06 },
  settled: { lower: 2, droop: 42, reach: 1, plump: 1 },
  dormant: { lower: 30, droop: 62, reach: 0.94, plump: 0.72 },
}

/** Broad, with soft waves along the edge. */
const LEAF: LeafEdge = [
  [-0.04, 0.92],
  [0.18, 0.84],
  [0.34, 1.2],
  [0.46, 0.88],
  [0.6, 1.02],
  [0.7, 0.58],
  [0.84, 0.5],
]
/** Half the width of a fruit from cap to end: slim shoulders and a heavy belly. */
const FRUIT = [
  [0, 0.27],
  [0.24, 0.34],
  [0.52, 0.48],
  [0.8, 0.45],
  [0.98, 0.17],
] as const

type LeafSpec = readonly [along: number, heading: number, length: number, far?: true]

function drawLeaf(at: Point, heading: number, length: number, mood: PlantMood, far = false): Shape[] {
  const { lower, droop, reach, plump } = POSTURE[mood]
  const side = heading < 0 ? -1 : 1
  const start = heading + side * lower
  const foot: Point = [at[0] + sin(start) * length * 0.2, at[1] - cos(start) * length * 0.2]
  const bend = side * droop
  const place = bentPlace(foot, start, length * 0.84 * reach, bend)
  const width = length * 0.34 * plump
  const veins = [0.2, 0.42].flatMap((along) =>
    [-1, 1].map((edge) => leafPath(place(along, 0), place(along + 0.19, edge * width * 0.62), 1.5)),
  )
  const petiole: Point = [foot[0] + sin(start) * 3, foot[1] - cos(start) * 3]
  return [
    { d: leafPath(at, petiole, 4.6), fill: 'var(--stem)', ink: true },
    { d: leafOutline(place, LEAF, width), fill: far ? 'var(--leaf-deep)' : 'var(--leaf)', ink: true },
    {
      d: leafSun(place, width, sunnySide(start + bend * 0.5)),
      fill: far ? 'var(--leaf)' : 'var(--leaf-light)',
    },
    {
      d: leafPath(at, petiole, 2.8) + stalkPath(place, 1.1, 0.5, 0.9) + veins.join(''),
      fill: 'var(--vein)',
    },
  ]
}

interface FruitSpec {
  along: number
  /** Where the cap hangs, from the point on the stem. */
  hang: Point
  length: number
  /** Leans outward a little, in degrees. */
  lean: number
}

interface Bush {
  height: number
  leaves: readonly LeafSpec[]
  fruit: readonly FruitSpec[]
  /** Offset from the tip of the stem. */
  flower: Point
}

const YOUNG_BUSH: Bush = {
  height: 74,
  leaves: [
    [0.5, 64, 58, true],
    [0.72, -46, 54, true],
    [0.26, -78, 54],
    [0.9, 38, 46],
    [1, -14, 36],
  ],
  fruit: [{ along: 0.62, hang: [19, 15], length: 19, lean: 8 }],
  flower: [-15, 17],
}

const FULL_BUSH: Bush = {
  height: 112,
  leaves: [
    [0.42, 70, 74, true],
    [0.5, -66, 74, true],
    [0.74, 52, 66, true],
    [0.8, -44, 64, true],
    [0.16, -84, 56],
    [0.14, 84, 52],
    [0.94, 34, 50],
    [1, -18, 44],
  ],
  fruit: [
    { along: 0.78, hang: [32, 11], length: 46, lean: 7 },
    { along: 0.64, hang: [-30, 7], length: 54, lean: -7 },
    { along: 0.4, hang: [13, 5], length: 40, lean: 4 },
  ],
  flower: [-24, 25],
}

function stemSpine(bush: Bush): SpinePoint[] {
  return growSpine([soilX, soilY + 1], 1, bush.height, (t) => 6 * sin(t * 400), 20)
}

const pointAt = (spine: readonly SpinePoint[], along: number) =>
  spine[Math.round(along * (spine.length - 1))]!

function capPoint(fruit: FruitSpec, spine: readonly SpinePoint[]): { from: Point; cap: Point } {
  const from = pointAt(spine, fruit.along).at
  return { from, cap: [from[0] + fruit.hang[0], from[1] + fruit.hang[1]] }
}

function drawFruit(fruit: FruitSpec, spine: readonly SpinePoint[]): Shape[] {
  const { from, cap } = capPoint(fruit, spine)
  const { length, lean } = fruit
  const width = length * 0.46 + 2
  const place = bentPlace(cap, 180 - lean, length, lean * 2.4)
  const side = (hand: 1 | -1) => FRUIT.map(([along, half]) => place(along, half * width * hand))
  /** Pointed sepals that hug the shoulders. The fruit hangs, so its left is the page's right. */
  const crown = curvePath(
    ([
      [-0.05, -0.34],
      [0, -0.46],
      [0.27, -0.46],
      [-0.06, -0.3],
      [0.36, -0.15],
      [-0.08, 0],
      [0.36, 0.17],
      [-0.06, 0.3],
      [0.25, 0.47],
      [0, 0.46],
      [-0.05, 0.34],
      [-0.2, 0],
    ] as const).map(([along, across]) => place((along * width * 2) / length, across * width)),
  )
  return [
    { d: leafPath(from, [cap[0], cap[1] + 1], 5, -Math.sign(lean) * 6), fill: 'var(--calyx)', ink: true },
    { d: closedPath([...side(1), ...side(-1).reverse()]), fill: 'var(--fruit)', ink: true },
    {
      d: curvePath([
        place(0.12, -width * 0.29),
        place(0.7, -width * 0.7),
        place(0.98, -width * 0.02),
        place(0.72, -width * 0.24),
      ]),
      fill: 'var(--fruit-deep)',
    },
    {
      d: curvePath([
        place(0.22, width * 0.18),
        place(0.56, width * 0.52),
        place(0.84, width * 0.22),
        place(0.58, width * 0.08),
      ]),
      fill: 'var(--fruit-light)',
    },
    { d: crown, fill: 'var(--calyx)', ink: true },
    {
      d: blob(cap[0] - width * 0.12, cap[1] - 0.6, width * 0.15, width * 0.08, 402),
      fill: 'var(--calyx-light)',
    },
  ]
}

/** A nodding five-pointed star with an ochre middle. */
function drawFlower([x, y]: Point, mood: PlantMood): Shape[] {
  const { open, lean } = {
    fresh: { open: 1.08, lean: 8 },
    settled: { open: 1, lean: 14 },
    dormant: { open: 0.74, lean: 40 },
  }[mood]
  const star = (size: number, width: number) =>
    [0, 72, 144, 216, 288]
      .map((turn) =>
        leafPath(
          [x, y],
          [x + sin(turn - lean) * size * open, y - cos(turn - lean) * size * 0.88 * open],
          width * open,
        ),
      )
      .join('')
  return [
    { d: star(13, 11.6) + blob(x, y, 6.6 * open, 6 * open, 411), fill: 'var(--flower)', ink: true },
    { d: star(11.4, 3.4), fill: 'var(--flower-light)' },
    { d: blob(x, y + 0.4, 3.5, 3.4, 412, 0.1), fill: 'var(--flower-heart)' },
  ]
}

function drawStem(points: readonly SpinePoint[], width: number): Shape[] {
  const spine = points.filter((_, index) => index % 5 === 0)
  return [
    { d: ribbonPath(spine, (t) => mix(width, width * 0.6, t)), fill: 'var(--stem)', ink: true },
    {
      d: ribbonPath(
        spine.map((point) => ({ ...point, at: [point.at[0] - width * 0.14, point.at[1]] as const })),
        (t) => mix(width * 0.36, width * 0.2, t),
      ),
      fill: 'var(--stem-light)',
    },
  ]
}

function sproutSpine(mood: PlantMood) {
  const [height, bow] = ({ fresh: [36, 5], settled: [32, 3], dormant: [30, -24] } as const)[mood]
  return growSpine([soilX, soilY], -2, height, (t) => bow * t ** 1.5, 10)
}

/** Two round seed leaves and the first pair of wavy ones. */
function drawSprout(mood: PlantMood): Shape[] {
  const spine = sproutSpine(mood)
  const [middle, top] = [spine[6]!, spine[10]!]
  const drop = { fresh: 68, settled: 80, dormant: 116 }[mood]
  const seedLeaves = [-1, 1].flatMap((side): Shape[] => {
    const tip: Point = [middle.at[0] + sin(side * drop) * 20, middle.at[1] - cos(side * drop) * 20]
    return [
      { d: leafPath(middle.at, tip, 13, -side * 2), fill: 'var(--leaf)', ink: true },
      { d: leafPath(middle.at, tip, 5.6, -side * 4.4), fill: 'var(--leaf-light)' },
    ]
  })
  return [
    ...seedLeaves,
    ...drawStem(spine, 4.6),
    ...drawLeaf(top.at, 34, 25, mood),
    ...drawLeaf(top.at, -36, 28, mood),
  ]
}

/** A small round seed with a dent where it once held on. */
function drawSeed(mood: PlantMood): Shape[] {
  const y = soilY - 14.5 + { fresh: 0, settled: 0.8, dormant: 2.6 }[mood]
  return [
    { d: blob(soilX, y, 10.4, 9.4, 421), fill: 'var(--seed)', ink: true },
    { d: leafPath([soilX + 8.6, y - 4], [soilX - 4, y + 8], 5, -2.6), fill: 'var(--seed-deep)' },
    { d: blob(soilX + 2.6, y - 6, 2, 1.4, 423), fill: 'var(--seed-deep)' },
    { d: blob(soilX - 3.4, y - 3, 4, 3, 422, 0.1), fill: 'var(--seed-light)' },
  ]
}

export const Eggplant = memo(function Eggplant({ stage, mood }: PlantArtProps) {
  if (stage === 0) {
    return (
      <SeedMound at={SOIL}>
        <Shapes of={drawSeed(mood)} />
        <Dew beads={[[104, 165, 2.3], [88, 174, 1.8]]} />
      </SeedMound>
    )
  }
  if (stage === 1) {
    const { at: [x, y] } = sproutSpine('fresh')[10]!
    return (
      <Sway from={SOIL}>
        <Shapes of={drawSprout(mood)} />
        <Dew beads={[[x - 12, y - 13, 2.2], [x + 12, y - 10, 2], [x - 13, y + 11, 1.7]]} />
        <Dust at={[[91, 157], [104, 158], [97, 153]]} />
      </Sway>
    )
  }
  const bush = stage === 2 ? YOUNG_BUSH : FULL_BUSH
  const spine = stemSpine(bush)
  const tip = pointAt(spine, 1).at
  const flower: Point = [tip[0] + bush.flower[0], tip[1] + bush.flower[1]]
  const leaves = (far: boolean) =>
    bush.leaves
      .filter((leaf) => Boolean(leaf[3]) === far)
      .flatMap(([along, heading, length]) =>
        drawLeaf(pointAt(spine, along).at, heading, length, mood, far),
      )
  const beads = bush.leaves.map(([along, heading, length], index): Bead => {
    const { at: [x, y] } = pointAt(spine, along)
    const reach = length * (0.52 + (index % 3) * 0.08)
    return [x + sin(heading) * reach, y - cos(heading) * reach * 0.8, 1.9 + (index % 3) * 0.4]
  })
  return (
    <Sway from={SOIL} stiff>
      <Shapes of={leaves(true)} />
      <Shapes of={drawStem(spine, stage === 2 ? 6 : 7.6)} />
      <Shapes of={leaves(false)} />
      <Shapes of={drawFlower(flower, mood)} />
      {bush.fruit.map((fruit, index) => (
        <Sway key={fruit.along} from={capPoint(fruit, spine).from} layer={index % 2 ? 2 : 1}>
          <Shapes of={drawFruit(fruit, spine)} />
        </Sway>
      ))}
      <Dew beads={beads} />
      <Dust at={[[tip[0] - 10, tip[1] + 6], [tip[0] + 12, tip[1] + 9], [tip[0] + 2, tip[1] + 2]]} />
    </Sway>
  )
})
