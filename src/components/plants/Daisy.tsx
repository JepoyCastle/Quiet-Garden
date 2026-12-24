import { memo } from 'react'
import type { PlantMood } from '../../lib/types.ts'
import { GROW_POT } from './containers/vegetables.tsx'
import { closedPath, cos, leafPath, sin } from './geometry.ts'
import type { Point } from './geometry.ts'
import { Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, PlantArtProps, Shape } from './parts.tsx'
import { backToFront, placePetal } from './petals.ts'
import type { Bloom, PlacedPetal } from './petals.ts'
import './Daisy.css'

const [soilX, soilY] = GROW_POT.soil

interface Flower {
  /** Offset from the middle of the soil, and height above it. */
  x: number
  up: number
  size: number
  bud?: boolean
}

/** One tier of the cushion: a ruff of leaves with flowers sitting on it. Back tier first. */
interface Tier {
  headings: number[]
  leaf: number
  flowers: Flower[]
}

const FULL_TIERS: Tier[] = [
  {
    headings: [-66, -47, -29, -11, 8, 27, 46, 65],
    leaf: 58,
    flowers: [
      { x: -21, up: 92, size: 0.92, bud: true },
      { x: 31, up: 91, size: 0.98, bud: true },
      { x: -40, up: 72, size: 0.98 },
      { x: 6, up: 82, size: 1.08 },
      { x: 47, up: 68, size: 0.96 },
    ],
  },
  {
    headings: [-84, -62, -40, -16, 14, 38, 61, 83],
    leaf: 44,
    flowers: [
      { x: -68, up: 54, size: 0.82, bud: true },
      { x: 71, up: 46, size: 0.86, bud: true },
      { x: -17, up: 53, size: 1.16 },
      { x: 24, up: 50, size: 1.04 },
      { x: -52, up: 38, size: 0.94 },
    ],
  },
  {
    headings: [-98, -76, -48, -18, 16, 46, 74, 97],
    leaf: 33,
    flowers: [
      { x: 49, up: 29, size: 1.02 },
      { x: 6, up: 20, size: 1.1 },
      { x: -29, up: 13, size: 0.96 },
    ],
  },
]

const YOUNG_TIERS: Tier[] = [
  {
    headings: [-58, -30, -4, 24, 52],
    leaf: 44,
    flowers: [
      { x: -19, up: 64, size: 1, bud: true },
      { x: 30, up: 59, size: 0.96, bud: true },
      { x: 5, up: 70, size: 0.94 },
    ],
  },
  {
    headings: [-88, -62, -30, 6, 38, 66, 90],
    leaf: 33,
    flowers: [
      { x: -42, up: 40, size: 0.94, bud: true },
      { x: 46, up: 34, size: 0.9, bud: true },
      { x: -10, up: 36, size: 0.96 },
    ],
  },
]

const SPROUT_TIERS: Tier[] = [
  { headings: [-46, 0, 44], leaf: 34, flowers: [] },
  { headings: [-84, -28, 30, 82], leaf: 26, flowers: [] },
]

const POSTURE: Record<PlantMood, { lift: number; splay: number }> = {
  fresh: { lift: 1.04, splay: 0.95 },
  settled: { lift: 1, splay: 1 },
  dormant: { lift: 0.9, splay: 1.1 },
}

const bloomAt = ({ x, up }: Flower, mood: PlantMood): Point => [
  soilX + x,
  soilY - up * POSTURE[mood].lift,
]

/**
 * A round-ended petal in two curves, written as steps from its foot. There are over a hundred on
 * a full cushion, so each one is kept as short as it can be.
 */
function smallPetal({ place }: PlacedPetal, width: number): string {
  const [x0, y0] = place(0, 0.4 * width)
  const [tipX, tipY] = place(1, 0)
  const by = (along: number, across: number, fromX: number, fromY: number) => {
    const [x, y] = place(along, across * width)
    return `${tenth(x - fromX)} ${tenth(y - fromY)}`
  }
  return (
    `M${tenth(x0)} ${tenth(y0)}` +
    `c${by(0.4, 1.05, x0, y0)} ${by(1.02, 1.25, x0, y0)} ${by(1, 0, x0, y0)}` +
    `c${by(1.02, -1.25, tipX, tipY)} ${by(0.4, -1.05, tipX, tipY)} ${by(0, -0.4, tipX, tipY)}Z`
  )
}

const tenth = (value: number) => String(Math.round(value * 10) / 10)

function button([x, y]: Point, rx: number, ry: number): string {
  return closedPath(
    [8, 66, 128, 186, 248, 306].map((angle, index): Point => {
      const reach = index % 2 ? 0.96 : 1.03
      return [x + cos(angle) * rx * reach, y + sin(angle) * ry * reach]
    }),
  )
}

const PETALS = 12

function drawOpen(flower: Flower, mood: PlantMood): Shape[] {
  const asleep = mood === 'dormant'
  const { x, size } = flower
  const bloom: Bloom = {
    center: bloomAt(flower, mood),
    tilt: { fresh: 68, settled: 60, dormant: 14 }[mood],
    roll: asleep ? x * 0.5 + (x < 0 ? -14 : 14) : x * 0.24,
  }
  const petals = backToFront(
    Array.from({ length: PETALS }, (_, index) => ({
      azimuth: x * 3 + (index * 360) / PETALS,
      index,
    })),
  ).map(({ azimuth, index }) => ({
    d: smallPetal(
      placePetal(bloom, {
        azimuth,
        elevation: { fresh: 2, settled: 12, dormant: 52 }[mood] + (index % 2) * 5,
        curl: asleep ? 58 : 8,
        length: (14.4 + (index % 3)) * size * (asleep ? 1.34 : 1),
        inset: 4.8 * size,
      }),
      4.4 * size,
    ),
    sun: cos(azimuth - 130),
    onTop: index % 2 === 0,
  }))
  const join = (list: typeof petals) => list.map(({ d }) => d).join('')
  const heart = placePetal(bloom, { azimuth: 90, elevation: 90, curl: 0, length: 1 }).place(2, 0)
  const r = 7.2 * size * (asleep ? 0.02 : 1)
  const cup = 6.6 * size * (asleep ? 1 : 0.02)
  return [
    { d: join(petals), fill: 'var(--petal)', ink: true },
    { d: join(petals.filter(({ sun, onTop }) => sun < 0.2 && !onTop)), fill: 'var(--petal-deep)' },
    { d: join(petals.filter(({ sun, onTop }) => sun > -0.3 && onTop)), fill: 'var(--petal-light)' },
    { d: button(heart, r, r * 0.86), fill: 'var(--heart-deep)' },
    { d: button([heart[0] - r * 0.16, heart[1] - r * 0.18], r * 0.74, r * 0.58), fill: 'var(--heart)' },
    { d: button(bloom.center, cup, cup * 0.72), fill: 'var(--leaf)' },
  ]
}

/** Petals still tucked together, showing their blushing backs. */
function drawBud(flower: Flower, mood: PlantMood): Shape[] {
  const { x, size } = flower
  const bloom: Bloom = {
    center: bloomAt(flower, mood),
    tilt: 16,
    roll: x * (mood === 'dormant' ? 0.9 : 0.34),
  }
  const ring = (count: number, turn: number, length: number, width: number) =>
    backToFront(
      Array.from({ length: count }, (_, index) => ({ azimuth: turn + (index * 360) / count })),
    ).map(({ azimuth }) =>
      smallPetal(
        placePetal(bloom, { azimuth, elevation: 48, curl: 62, length: length * size, inset: 3 * size }),
        width * size,
      ),
    )
  const petals = ring(6, 30, { fresh: 21, settled: 19, dormant: 18 }[mood], 5.4)
  const sepals = ring(5, 18, 10, 5).slice(2)
  return [
    { d: petals.join(''), fill: 'var(--blush)', ink: true },
    { d: petals.filter((_, index) => index % 2).join(''), fill: 'var(--petal-light)' },
    { d: sepals.join(''), fill: 'var(--leaf)', ink: true },
    { d: sepals[0]!, fill: 'var(--leaf-light)' },
  ]
}

function drawLeaves({ headings, leaf }: Tier, mood: PlantMood): Shape[] {
  const blades = headings.map((heading, index) => {
    const out = heading * POSTURE[mood].splay
    const length = leaf * (1 - (index % 3) * 0.07) * (mood === 'dormant' ? 0.94 : 1)
    const base: Point = [soilX + sin(heading) * 16, soilY + Math.abs(cos(heading)) * 2]
    const tip: Point = [base[0] + sin(out) * length, base[1] - cos(out) * length * 0.92]
    const bend = heading > 0 ? -2.6 : 2.6
    return {
      whole: leafPath(base, tip, 15, bend),
      sunny: leafPath(base, tip, 6.4, bend * 2.2),
    }
  })
  const join = (list: string[]) => list.join('')
  return [
    { d: join(blades.map(({ whole }) => whole)), fill: 'var(--leaf-deep)', ink: true },
    { d: join(blades.filter((_, index) => index % 2).map(({ whole }) => whole)), fill: 'var(--leaf)' },
    { d: join(blades.map(({ sunny }) => sunny)), fill: 'var(--leaf-light)' },
  ]
}

function drawStems({ flowers }: Tier, mood: PlantMood): Shape[] {
  if (flowers.length === 0) return []
  const stems = flowers.map((flower) =>
    leafPath([soilX + flower.x * 0.3, soilY], bloomAt(flower, mood), 4.4, flower.x * 0.09),
  )
  return [{ d: stems.join(''), fill: 'var(--leaf)', ink: true }]
}

function drawSeed(mood: PlantMood): Shape[] {
  const sink = { fresh: 0, settled: 1, dormant: 2.5 }[mood]
  const base: Point = [soilX - 6, soilY - 3 + sink]
  const tip: Point = [soilX + 6, soilY - 27 + sink]
  return [
    { d: leafPath(tip, base, 17), fill: 'var(--husk)', ink: true },
    { d: leafPath([tip[0] - 1, tip[1] + 3], [base[0], base[1] - 3], 7, 2.4), fill: 'var(--husk-light)' },
  ]
}

export const Daisy = memo(function Daisy({ stage, mood }: PlantArtProps) {
  if (stage === 0) {
    return (
      <SeedMound at={GROW_POT.soil}>
        <Shapes of={drawSeed(mood)} />
        <Dew beads={[[soilX + 2, soilY - 15, 2.4], [soilX - 11, soilY - 8, 1.9]]} />
      </SeedMound>
    )
  }
  const tiers = stage === 3 ? FULL_TIERS : stage === 2 ? YOUNG_TIERS : SPROUT_TIERS
  const blooms = tiers.flatMap(({ flowers }) => flowers.filter(({ bud }) => !bud))
  const beads: Bead[] =
    stage === 1
      ? [[soilX - 19, soilY - 11, 2.2], [soilX + 21, soilY - 13, 2]]
      : blooms
          .filter((_, index) => index % 2 === 0)
          .map((flower, index) => {
            const [x, y] = bloomAt(flower, 'fresh')
            return [x + (index % 2 ? 9 : -10), y + 4 - (index % 3) * 4, 2.3]
          })
  const flecks: Point[] =
    stage === 1
      ? [[soilX - 14, soilY - 14], [soilX + 12, soilY - 17], [soilX + 2, soilY - 9]]
      : blooms.map((flower) => {
          const [x, y] = bloomAt(flower, 'dormant')
          return [x + flower.x * 0.12 - 3, y - 9]
        })
  return (
    <>
      {tiers.map((tier, index) => (
        <Sway key={tier.leaf} from={GROW_POT.soil} layer={([0, 1, 2] as const)[index]}>
          <Shapes of={drawStems(tier, mood)} />
          <Shapes of={drawLeaves(tier, mood)} />
          {tier.flowers.map((flower) => (
            <Shapes key={flower.x} of={flower.bud ? drawBud(flower, mood) : drawOpen(flower, mood)} />
          ))}
        </Sway>
      ))}
      <Dew beads={beads} />
      <Dust at={flecks} />
    </>
  )
})
