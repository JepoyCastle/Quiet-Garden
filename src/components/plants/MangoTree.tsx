import { memo } from 'react'
import type { PlantMood } from '../../lib/types.ts'
import {
  closedPath,
  cos,
  growSpine,
  leafPath,
  mix,
  ribbonPath,
  seededRandom,
  sin,
} from './geometry.ts'
import type { Point, SpinePoint } from './geometry.ts'
import { MOUND } from './containers/trees.tsx'
import { Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, PlantArtProps, Shape } from './parts.tsx'
import './MangoTree.css'

const [soilX, soilY] = MOUND.soil

/** The leaves always hang; how far, and how wide they open, is what the mood changes. */
const POSTURE: Record<PlantMood, { hang: number; reach: number; plump: number; sink: number }> = {
  fresh: { hang: 0.1, reach: 1.02, plump: 1.08, sink: -1 },
  settled: { hang: 0.2, reach: 1, plump: 1, sink: 0 },
  dormant: { hang: 0.56, reach: 0.98, plump: 0.8, sink: 4 },
}

type Tone = 'shade' | 'green' | 'flush'

/** Leaves underneath, leaves on top, and the sunny half of those on top. */
const TONES: Record<Tone, readonly [string, string, string]> = {
  shade: ['var(--leaf-shade)', 'var(--leaf-deep)', 'var(--leaf)'],
  green: ['var(--leaf-deep)', 'var(--leaf)', 'var(--leaf-light)'],
  flush: ['var(--flush-deep)', 'var(--flush)', 'var(--flush-light)'],
}

/** A mop of long leaves that fall outward and down over the ones below. */
interface Clump {
  at: Point
  rx: number
  ry: number
  tone: Tone
}

interface Mango {
  /** Where the long stalk leaves the crown, and how far the fruit hangs below. */
  from: Point
  drop: number
  size: number
}

interface Bough {
  layer: 0 | 1 | 2
  from: Point
  behindWood?: boolean
  clumps: Clump[]
  mangoes: Mango[]
}

interface Tree {
  trunk: number
  girth: number
  limbs: { at: number; heading: number; length: number; bend: number }[]
  boughs: Bough[]
}

const FULL_TREE: Tree = {
  trunk: 112,
  girth: 17,
  limbs: [
    { at: 3, heading: -50, length: 84, bend: 26 },
    { at: 4, heading: 46, length: 76, bend: -14 },
  ],
  boughs: [
    {
      layer: 0,
      from: [100, 120],
      behindWood: true,
      clumps: [
        { at: [60, 58], rx: 28, ry: 24, tone: 'shade' },
        { at: [142, 57], rx: 27, ry: 24, tone: 'shade' },
        { at: [86, 41], rx: 29, ry: 22, tone: 'shade' },
        { at: [102, 92], rx: 36, ry: 24, tone: 'shade' },
      ],
      mangoes: [],
    },
    {
      layer: 1,
      from: [100, 134],
      clumps: [
        { at: [119, 40], rx: 25, ry: 20, tone: 'flush' },
        { at: [48, 84], rx: 24, ry: 22, tone: 'green' },
        { at: [153, 85], rx: 23, ry: 22, tone: 'green' },
        { at: [52, 72], rx: 15, ry: 13, tone: 'flush' },
      ],
      mangoes: [
        { from: [38, 100], drop: 24, size: 0.98 },
        { from: [161, 100], drop: 27, size: 1.02 },
      ],
    },
    {
      layer: 2,
      from: [100, 134],
      clumps: [
        { at: [98, 67], rx: 30, ry: 23, tone: 'green' },
        { at: [73, 95], rx: 26, ry: 21, tone: 'green' },
        { at: [130, 96], rx: 26, ry: 21, tone: 'green' },
      ],
      mangoes: [
        { from: [58, 106], drop: 33, size: 1.04 },
        { from: [81, 108], drop: 18, size: 0.92 },
        { from: [134, 106], drop: 28, size: 1 },
      ],
    },
  ],
}

const YOUNG_TREE: Tree = {
  trunk: 92,
  girth: 11,
  limbs: [
    { at: 4, heading: -50, length: 44, bend: 18 },
    { at: 5, heading: 48, length: 42, bend: -14 },
  ],
  boughs: [
    {
      layer: 0,
      from: [100, 140],
      behindWood: true,
      clumps: [{ at: [101, 112], rx: 28, ry: 20, tone: 'shade' }],
      mangoes: [],
    },
    {
      layer: 1,
      from: [100, 146],
      clumps: [
        { at: [106, 93], rx: 22, ry: 16, tone: 'flush' },
        { at: [72, 121], rx: 23, ry: 18, tone: 'green' },
        { at: [130, 122], rx: 22, ry: 18, tone: 'green' },
      ],
      mangoes: [
        { from: [64, 132], drop: 25, size: 0.76 },
        { from: [84, 134], drop: 16, size: 0.68 },
        { from: [133, 134], drop: 21, size: 0.72 },
      ],
    },
  ],
}

const at1 = (value: number) => Math.round(value * 10) / 10

const oval = ([x, y]: Point, rx: number, ry: number) =>
  `M${at1(x - rx)} ${at1(y)}a${at1(rx)} ${at1(ry)} 0 1 1 ${at1(rx * 2)} 0` +
  `a${at1(rx)} ${at1(ry)} 0 1 1 ${at1(rx * -2)} 0Z`

interface Blade {
  base: Point
  /** Degrees clockwise from straight up, -180 to 180. */
  heading: number
  length: number
  width: number
}

/** A long pointed leaf with a slight arch, in two curves. `slim` draws only its sunny half. */
function blade({ base: [x, y], heading, length, width }: Blade, hang: number, slim = 1): string {
  const turned = mix(heading, heading < 0 ? -180 : 180, hang)
  const [dx, dy] = [sin(turned), -cos(turned)]
  const half = width * slim
  const shift = slim === 1 ? 0 : (dx < 0 ? 1 : -1) * width * 0.32
  const arch = Math.abs(dx) * length * 0.14
  const belly = (side: number) =>
    `${at1(x + dx * length * 0.46 - dy * side)} ${at1(y + dy * length * 0.46 + dx * side - arch)}`
  return (
    `M${at1(x)} ${at1(y)}Q${belly(shift + half)} ${at1(x + dx * length)} ${at1(y + dy * length)}` +
    `Q${belly(shift - half)} ${at1(x)} ${at1(y)}Z`
  )
}

/**
 * How the leaves lie in a clump: where each starts (1 is the edge of the clump), where it points
 * and how long it is. A few tips stand up, the sides reach out and everything below hangs.
 */
type LeafPlace = readonly [across: number, down: number, heading: number, size: number]
const UNDER: readonly LeafPlace[] = [
  [-0.42, -0.5, -58, 0.78],
  [0.02, -0.56, -10, 0.7],
  [0.4, -0.5, 50, 0.8],
  [-0.6, -0.2, -98, 0.9],
  [0.6, -0.2, 97, 0.9],
  [-0.62, 0.2, -136, 1],
  [-0.36, 0.34, -157, 1.08],
  [-0.06, 0.4, -177, 1.05],
  [0.26, 0.36, 163, 1.1],
  [0.58, 0.22, 138, 1],
]
const OVER: readonly LeafPlace[] = [
  [-0.3, -0.46, -84, 0.86],
  [0.26, -0.46, 80, 0.88],
  [-0.44, -0.12, -122, 0.95],
  [0.46, -0.1, 121, 0.95],
  [-0.24, 0.02, -152, 0.98],
  [0.26, 0.04, 151, 1],
  [0.04, -0.12, 178, 1],
  [-0.12, -0.5, -134, 0.82],
  [0.14, -0.5, 136, 0.8],
]

function drawClump({ at, rx, ry, tone }: Clump, mood: PlantMood): Shape[] {
  const { hang, reach, plump, sink } = POSTURE[mood]
  const random = seededRandom(Math.round(at[0] * 17 + at[1]))
  const [x, y] = [at[0], at[1] + sink]
  const [under, over, sunny] = TONES[tone]
  // Clumps on the right are mirrored, so that no two neighbours match.
  const side = x > 100 ? -1 : 1
  const grow = (places: readonly LeafPlace[]) =>
    places.map(([across, down, heading, size]): Blade => {
      const grown = size * (0.92 + random() * 0.16)
      return {
        base: [x + side * across * rx, y + down * ry],
        heading: side * heading + (random() - 0.5) * 24,
        length: (rx * 0.5 + 12) * grown * reach,
        width: (rx * 0.1 + 5.6) * plump,
      }
    })
  const paint = (blades: Blade[], slim?: number) =>
    blades.map((one) => blade(one, hang, slim)).join('')
  const [lower, upper] = [grow(UNDER), grow(OVER)]
  const lit = [...upper, ...lower.filter(({ heading }) => heading < 60 && heading > -110)]
  return [
    { d: oval([x, y], rx * 0.74, ry * 0.76) + paint(lower), fill: under, ink: true },
    { d: paint(upper), fill: over },
    { d: paint(lit, 0.4), fill: sunny },
  ]
}

/** Outline of a mango as [across, down] from the stalk: a full shoulder and a small beak. */
const MANGO: readonly Point[] = [
  [0, 0],
  [6.6, 3.2],
  [8.6, 11],
  [5.4, 19],
  [-1.6, 22],
  [-7.4, 17],
  [-8, 8.4],
  [-5, 1.6],
]
const CHEEK: readonly Point[] = [
  [2, 1.4],
  [6.6, 3.2],
  [8.6, 11],
  [5.4, 19],
  [0.4, 21.4],
  [3.6, 15],
  [4, 8],
]
const GLEAM: readonly Point[] = [
  [-3.4, 4],
  [-1.4, 7],
  [-3, 12],
  [-5.4, 13],
  [-6, 8],
]

function drawMangoes(mangoes: readonly Mango[], ripeness: 'unripe' | 'ripe', mood: PlantMood): Shape[] {
  if (mangoes.length === 0) return []
  const { sink } = POSTURE[mood]
  const outline = (points: readonly Point[]) =>
    mangoes
      .map(({ from: [x, y], drop, size }, index) => {
        const flip = index % 2 ? -1 : 1
        const top = y + sink * 1.3 + drop
        return closedPath(points.map(([dx, dy]) => [x + dx * size * flip, top + dy * size]))
      })
      .join('')
  const stalks = mangoes
    .map(({ from: [x, y], drop }, index) => {
      const spine = growSpine([x, y + sink], 180, drop + 2, (t) => (index % 2 ? 7 : -7) * sin(t * 360), 2)
      return ribbonPath(spine, () => 1.8)
    })
    .join('')
  return [
    { d: stalks, fill: 'var(--stalk)', ink: true },
    { d: outline(MANGO), fill: `var(--${ripeness})`, ink: true },
    { d: outline(CHEEK), fill: `var(--${ripeness}-cheek)` },
    { d: outline(GLEAM), fill: `var(--${ripeness}-light)` },
  ]
}

function drawLimb(spine: SpinePoint[], width: (t: number) => number): Shape[] {
  const lit = spine.map((point) => {
    const [x, y] = point.at
    return { ...point, at: [x - width(point.t) * 0.26, y] as const }
  })
  return [
    { d: ribbonPath(spine, width), fill: 'var(--bark)', ink: true },
    { d: ribbonPath(lit, (t) => width(t) * 0.34), fill: 'var(--bark-light)' },
  ]
}

function drawWood({ trunk, girth, limbs }: Tree): Shape[] {
  const spine = growSpine([soilX, soilY + 3], 3, trunk, (t) => -8 * sin(t * 200), 8)
  const cracks = [2, 3, 5].map((step, index) => {
    const [x, y] = spine[step]!.at
    const shift = [0.16, 0.3, 0.12][index]! * girth
    return leafPath([x + shift, y + 5], [x + shift - 0.6, y - 7], 1.8)
  })
  return [
    ...limbs.flatMap(({ at, heading, length, bend }) =>
      drawLimb(
        growSpine(spine[at]!.at, heading, length, (t) => bend * t, 4),
        (t) => mix(girth * 0.52, 3.4, t),
      ),
    ),
    ...drawLimb(spine, (t) => girth * (0.66 + 0.8 * (1 - t) ** 6 - 0.2 * t)),
    { d: cracks.join(''), fill: 'var(--bark-deep)' },
  ]
}

/** A whip with a few grown leaves and a mop of blushing new ones on top. */
function drawWhip(mood: PlantMood): { stem: Shape[]; top: Shape[] } {
  const { hang, reach, plump } = POSTURE[mood]
  const spine = growSpine([soilX, soilY + 2], -4, 66 * reach, (t) => 10 * sin(t * 220), 8)
  const tip = spine[8]!.at
  const leaves = [3, 4, 5, 6].map((step, index): Blade => {
    const side = index % 2 ? 1 : -1
    const heading = side * (74 - index * 5)
    return { base: spine[step]!.at, heading, length: 30 * reach, width: 8.6 * plump }
  })
  return {
    stem: [
      ...drawLimb(spine, (t) => mix(5.6, 3.2, t)),
      { d: leaves.map((one) => blade(one, hang)).join(''), fill: 'var(--leaf)', ink: true },
      { d: leaves.map((one) => blade(one, hang, 0.36)).join(''), fill: 'var(--leaf-light)' },
    ],
    top: drawClump({ at: tip, rx: 15, ry: 13, tone: 'flush' }, mood),
  }
}

const STONE: readonly Point[] = [
  [-16, -2],
  [-15, -14],
  [-8, -24],
  [3, -29],
  [13, -25],
  [17, -15],
  [14, -4],
  [0, 2],
]
const STONE_LIGHT: readonly Point[] = [
  [-14, -5],
  [-12, -15],
  [-6, -23],
  [3, -27],
  [9, -25],
  [0, -18],
  [-6, -8],
]

/** The flat, hairy stone of a mango, set on its edge in the earth. */
function drawStone(mood: PlantMood): Shape[] {
  const sink = { fresh: 0, settled: 1, dormant: 2.5 }[mood]
  const at = ([x, y]: Point): Point => [soilX + x, soilY + y + sink]
  const hairs = [
    [[-10, -3], [-3, -25], 3],
    [[-4, -2], [4, -26], 2.4],
    [[3, -3], [9, -21], 1.6],
  ] as const
  return [
    { d: closedPath(STONE.map(at)), fill: 'var(--husk)', ink: true },
    { d: closedPath(STONE_LIGHT.map(at)), fill: 'var(--husk-light)' },
    {
      d: hairs.map(([base, tip, bend]) => leafPath(at(base), at(tip), 1.9, bend)).join(''),
      fill: 'var(--husk-deep)',
    },
  ]
}

export const MangoTree = memo(function MangoTree({ stage, mood }: PlantArtProps) {
  if (stage === 0) {
    return (
      <SeedMound at={MOUND.soil}>
        <Shapes of={drawStone(mood)} />
        <Dew beads={[[108, 194, 2.4], [94, 200, 1.9]]} />
      </SeedMound>
    )
  }
  if (stage === 1) {
    const { stem, top } = drawWhip(mood)
    return (
      <Sway from={MOUND.soil}>
        <Shapes of={stem} />
        <Shapes of={top} />
        <Dew beads={[[84, 176, 2.2], [115, 168, 2], [94, 142, 1.9]]} />
        <Dust at={[[92, 178], [96, 158], [104, 154]]} />
      </Sway>
    )
  }
  const tree = stage === 2 ? YOUNG_TREE : FULL_TREE
  const drawBough = ({ layer, from, clumps, mangoes }: Bough) => (
    <Sway key={layer} from={from} layer={layer}>
      <Shapes of={drawMangoes(mangoes, stage === 2 ? 'unripe' : 'ripe', mood)} />
      <Shapes of={clumps.flatMap((clump) => drawClump(clump, mood))} />
      <Dew beads={clumps.map(({ at, rx }, i): Bead => [at[0] - rx * 0.4, at[1] - 6 + i * 3, 2.3])} />
      <Dust at={clumps.map(({ at, ry }): Point => [at[0] + 6, at[1] - ry * 0.5])} />
    </Sway>
  )
  return (
    <Sway from={MOUND.soil} stiff>
      {tree.boughs.filter(({ behindWood }) => behindWood).map(drawBough)}
      <Shapes of={drawWood(tree)} />
      {tree.boughs.filter(({ behindWood }) => !behindWood).map(drawBough)}
    </Sway>
  )
})
