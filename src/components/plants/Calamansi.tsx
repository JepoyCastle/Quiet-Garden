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
import './Calamansi.css'

const [soilX, soilY] = MOUND.soil

/** Leaves stand out after water; asleep they hang a little and the crown settles. */
const POSTURE: Record<PlantMood, { hang: number; reach: number; plump: number; sink: number }> = {
  fresh: { hang: 0, reach: 1.05, plump: 1.06, sink: -1 },
  settled: { hang: 0.12, reach: 1, plump: 1, sink: 0 },
  dormant: { hang: 0.62, reach: 0.96, plump: 0.8, sink: 4 },
}

type Depth = 'back' | 'side' | 'front'

/** Outline, leaves and gloss, darkest at the back of the crown. */
const TONES: Record<Depth, readonly [string, string, string]> = {
  back: ['var(--leaf-shade)', 'var(--leaf-deep)', 'var(--leaf)'],
  side: ['var(--leaf-deep)', 'var(--leaf)', 'var(--leaf-light)'],
  front: ['var(--leaf-deep)', 'var(--leaf)', 'var(--leaf-gloss)'],
}

interface Clump {
  at: Point
  rx: number
  ry: number
}

interface Fruit {
  at: Point
  ripeness: 'unripe' | 'ripe'
}

/** A part of the crown that moves as one, with the point on the wood it hangs from. */
interface Bough {
  depth: Depth
  layer: 0 | 1 | 2
  from: Point
  clumps: Clump[]
  fruit: Fruit[]
  blossom: Point[]
}

interface Tree {
  /** Height of the trunk and how thick it is at the foot. */
  trunk: number
  girth: number
  limbs: { at: number; heading: number; length: number; bend: number }[]
  boughs: Bough[]
}

const FULL_TREE: Tree = {
  trunk: 112,
  girth: 13,
  limbs: [
    { at: 3, heading: -46, length: 62, bend: 26 },
    { at: 4, heading: 44, length: 60, bend: -22 },
  ],
  boughs: [
    {
      depth: 'back',
      layer: 0,
      from: [100, 120],
      clumps: [
        { at: [66, 62], rx: 32, ry: 28 },
        { at: [138, 64], rx: 32, ry: 28 },
        { at: [102, 50], rx: 36, ry: 29 },
      ],
      fruit: [
        { at: [80, 36], ripeness: 'ripe' },
        { at: [126, 42], ripeness: 'unripe' },
        { at: [153, 59], ripeness: 'ripe' },
        { at: [52, 58], ripeness: 'unripe' },
      ],
      blossom: [[106, 27], [148, 46]],
    },
    {
      depth: 'side',
      layer: 1,
      from: [100, 140],
      clumps: [
        { at: [54, 101], rx: 30, ry: 25 },
        { at: [147, 102], rx: 28, ry: 25 },
      ],
      fruit: [
        { at: [36, 105], ripeness: 'ripe' },
        { at: [47, 119], ripeness: 'unripe' },
        { at: [162, 107], ripeness: 'ripe' },
        { at: [156, 122], ripeness: 'ripe' },
      ],
      blossom: [[44, 88], [158, 90]],
    },
    {
      depth: 'front',
      layer: 2,
      from: [100, 140],
      clumps: [
        { at: [80, 118], rx: 27, ry: 19 },
        { at: [124, 119], rx: 26, ry: 19 },
        { at: [101, 88], rx: 37, ry: 28 },
      ],
      fruit: [
        { at: [83, 82], ripeness: 'ripe' },
        { at: [118, 95], ripeness: 'ripe' },
        { at: [105, 74], ripeness: 'unripe' },
        { at: [74, 123], ripeness: 'ripe' },
        { at: [127, 126], ripeness: 'unripe' },
        { at: [98, 108], ripeness: 'unripe' },
      ],
      blossom: [[95, 95], [124, 76]],
    },
  ],
}

const YOUNG_TREE: Tree = {
  trunk: 92,
  girth: 9,
  limbs: [
    { at: 4, heading: -42, length: 42, bend: 18 },
    { at: 5, heading: 40, length: 40, bend: -16 },
  ],
  boughs: [
    {
      depth: 'side',
      layer: 0,
      from: [100, 140],
      clumps: [{ at: [103, 98], rx: 27, ry: 23 }],
      fruit: [{ at: [113, 88], ripeness: 'unripe' }],
      blossom: [[93, 86]],
    },
    {
      depth: 'front',
      layer: 1,
      from: [100, 150],
      clumps: [
        { at: [73, 124], rx: 23, ry: 19 },
        { at: [129, 126], rx: 22, ry: 18 },
      ],
      fruit: [
        { at: [65, 131], ripeness: 'unripe' },
        { at: [81, 126], ripeness: 'unripe' },
        { at: [133, 133], ripeness: 'unripe' },
      ],
      blossom: [[126, 117]],
    },
  ],
}

const at1 = (value: number) => Math.round(value * 10) / 10

/**
 * One small leaf out of the hundreds in the crown, so it is only two curves. `heading` is in
 * degrees clockwise from straight up; `hang` turns it toward the ground.
 */
function leaf([x, y]: Point, heading: number, length: number, width: number, hang: number): string {
  const lean = ((heading + 540) % 360) - 180
  const turned = mix(lean, lean < 0 ? -165 : 165, hang)
  const [dx, dy] = [sin(turned), -cos(turned)]
  const belly = (side: number) =>
    `${at1(x + dx * length * 0.42 - dy * side)} ${at1(y + dy * length * 0.42 + dx * side)}`
  return (
    `M${at1(x)} ${at1(y)}Q${belly(width)} ${at1(x + dx * length)} ${at1(y + dy * length)}` +
    `Q${belly(-width)} ${at1(x)} ${at1(y)}Z`
  )
}

function drawClump({ at, rx, ry }: Clump, depth: Depth, mood: PlantMood): Shape[] {
  const { hang, reach, plump, sink } = POSTURE[mood]
  const random = seededRandom(Math.round(at[0] * 31 + at[1]))
  const [x, y] = [at[0], at[1] + sink]
  const [outline, base, gloss] = TONES[depth]
  const ring = (count: number, inset: number, length: number, width: number) =>
    Array.from({ length: count }, (_, i) => {
      const angle = ((i + random() * 0.5) * 360) / count
      const start: Point = [x + sin(angle) * rx * inset, y - cos(angle) * ry * inset]
      const size = reach * (0.88 + random() * 0.24)
      const heading = angle + (random() - 0.5) * 34
      return { angle, start, heading, length: length * size, width: width * plump * size }
    })
  const paint = (leaves: ReturnType<typeof ring>, slim = 1) =>
    leaves
      .map(({ start, heading, length, width }) =>
        leaf(start, heading, length * mix(1, slim, 0.3), width * slim, hang * (cos(heading) > 0 ? 0.6 : 1)),
      )
      .join('')
  const edge = ring(Math.round((rx + ry) / 4), 0.68, 19, 11.5)
  const middle = ring(6, 0.4, 17.5, 11.5)
  const heart = ring(3, 0.08, 16, 10)
  const sunny = [...edge, ...middle, ...heart].filter(({ angle }) => cos(angle + 40) > 0)
  return [
    { d: round([x, y], rx * 0.86, ry * 0.86, 0) + paint(edge), fill: outline, ink: true },
    { d: paint([...edge.filter(({ angle }) => cos(angle + 40) > 0.2), ...middle, ...heart]), fill: base },
    { d: paint(sunny, 0.42), fill: gloss },
  ]
}

/** Round, but not perfectly: a little flatter than wide, and tipped to one side. */
function round([x, y]: Point, rx: number, ry: number, tilt: number): string {
  const [dx, dy] = [cos(tilt) * rx, sin(tilt) * rx]
  const half = (side: number) =>
    `A${at1(rx)} ${at1(ry)} ${tilt} 1 1 ${at1(x + dx * side)} ${at1(y + dy * side)}`
  return `M${at1(x - dx)} ${at1(y - dy)}${half(1)}${half(-1)}Z`
}

function drawFruit(fruit: readonly Fruit[], radius: number, mood: PlantMood): Shape[] {
  const { sink } = POSTURE[mood]
  return (['unripe', 'ripe'] as const).flatMap((ripeness) => {
    const some = fruit.filter((one) => one.ripeness === ripeness)
    if (some.length === 0) return []
    const spots = (dx: number, dy: number, size: number) =>
      some
        .map(({ at: [x, y] }) => {
          const r = radius * size
          return round([x + dx * radius, y + sink * 1.4 + dy * radius], r * 1.04, r * 0.95, (x % 5) * 14 - 28)
        })
        .join('')
    return [
      { d: spots(0, 0, 1), fill: `var(--${ripeness})`, ink: true },
      { d: spots(-0.16, -0.2, 0.66), fill: `var(--${ripeness}-light)` },
      { d: spots(0.05, -0.86, 0.24), fill: 'var(--leaf-shade)' },
    ]
  })
}

function drawBlossom(blossom: readonly Point[], radius: number, mood: PlantMood): Shape[] {
  if (blossom.length === 0) return []
  const open = { fresh: 1.1, settled: 1, dormant: 0.68 }[mood]
  const { sink } = POSTURE[mood]
  const star = ([x, y]: Point) =>
    closedPath(
      Array.from({ length: 10 }, (_, i): Point => {
        const r = radius * open * (i % 2 ? 0.6 : 1.24)
        return [x + sin(i * 36 + x) * r, y + sink - cos(i * 36 + x) * r * 0.92]
      }),
    )
  return [
    { d: blossom.map(star).join(''), fill: 'var(--blossom)' },
    {
      d: blossom.map(([x, y]) => round([x, y + sink], radius * 0.36, radius * 0.32, 0)).join(''),
      fill: 'var(--blossom-heart)',
    },
  ]
}

function drawLimb(spine: SpinePoint[], width: (t: number) => number): Shape[] {
  const lit = spine.map((point) => {
    const [x, y] = point.at
    return { ...point, at: [x - width(point.t) * 0.24, y] as const }
  })
  return [
    { d: ribbonPath(spine, width), fill: 'var(--bark)', ink: true },
    { d: ribbonPath(lit, (t) => width(t) * 0.36), fill: 'var(--bark-light)' },
  ]
}

function drawWood({ trunk, girth, limbs }: Tree): Shape[] {
  const spine = growSpine([soilX, soilY + 3], -5, trunk, (t) => 12 * sin(t * 200), 8)
  return [
    ...limbs.flatMap(({ at, heading, length, bend }) =>
      drawLimb(
        growSpine(spine[at]!.at, heading, length, (t) => bend * t, 4),
        (t) => mix(girth * 0.56, 3, t),
      ),
    ),
    ...drawLimb(spine, (t) => girth * (0.62 + 0.85 * (1 - t) ** 7 - 0.26 * t)),
  ]
}

function drawWhip(mood: PlantMood): Shape[] {
  const { hang, reach, plump } = POSTURE[mood]
  const spine = growSpine([soilX, soilY + 2], 3, 82 * reach, (t) => -9 * sin(t * 220), 10)
  const leaves = [3, 5, 6, 7, 8, 9, 10].map((step, index) => {
    const { at, heading } = spine[step]!
    const side = index % 2 ? 1 : -1
    const lean = step === 10 ? 6 : side * (62 - step * 2)
    return { at, heading: heading + lean, length: (step === 3 ? 17 : 24) * reach, width: 13.5 * plump }
  })
  return [
    ...drawLimb(spine, (t) => mix(5, 2.6, t)),
    ...leaves.flatMap(({ at, heading, length, width }) => [
      { d: leaf(at, heading, length, width, hang), fill: 'var(--leaf)', ink: true },
      { d: leaf(at, heading, length * 0.94, width * 0.42, hang), fill: 'var(--leaf-gloss)' },
    ]),
  ]
}

/** A plump cream pip, half pushed into the earth. */
function drawPip(mood: PlantMood): Shape[] {
  const sink = { fresh: 0, settled: 1, dormant: 2.5 }[mood]
  const base: Point = [soilX - 6, soilY - 1 + sink]
  const tip: Point = [soilX + 7, soilY - 26 + sink]
  return [
    { d: leafPath(base, tip, 22), fill: 'var(--husk)', ink: true },
    { d: leafPath([base[0] - 1, base[1] - 4], [tip[0] - 1, tip[1] + 3], 10, -3.6), fill: 'var(--husk-light)' },
    { d: leafPath([base[0] + 3, base[1] - 3], [tip[0], tip[1] + 4], 2.4, 5), fill: 'var(--husk-deep)' },
  ]
}

export const Calamansi = memo(function Calamansi({ stage, mood }: PlantArtProps) {
  if (stage === 0) {
    return (
      <SeedMound at={MOUND.soil}>
        <Shapes of={drawPip(mood)} />
        <Dew beads={[[101, 199, 2.4], [92, 205, 1.9]]} />
      </SeedMound>
    )
  }
  if (stage === 1) {
    return (
      <Sway from={MOUND.soil}>
        <Shapes of={drawWhip(mood)} />
        <Dew beads={[[88, 164, 2.2], [112, 154, 2], [98, 130, 1.9]]} />
        <Dust at={[[92, 160], [108, 150], [100, 136]]} />
      </Sway>
    )
  }
  const tree = stage === 2 ? YOUNG_TREE : FULL_TREE
  const size = stage === 2 ? 5.6 : 6.4
  const [behind, inFront] = [
    tree.boughs.filter(({ depth }) => depth === 'back'),
    tree.boughs.filter(({ depth }) => depth !== 'back'),
  ]
  const drawBough = ({ depth, layer, from, clumps, fruit, blossom }: Bough) => (
    <Sway key={depth} from={from} layer={layer}>
      <Shapes of={clumps.flatMap((clump) => drawClump(clump, depth, mood))} />
      <Shapes of={[...drawBlossom(blossom, size, mood), ...drawFruit(fruit, size, mood)]} />
      <Dew beads={clumps.map(({ at, rx }, i): Bead => [at[0] - rx * 0.4, at[1] - 6 + i * 3, 2.3])} />
      <Dust at={clumps.map(({ at, ry }): Point => [at[0] + 5, at[1] - ry * 0.5])} />
    </Sway>
  )
  return (
    <Sway from={MOUND.soil} stiff>
      {behind.map(drawBough)}
      <Shapes of={drawWood(tree)} />
      {inFront.map(drawBough)}
    </Sway>
  )
})
