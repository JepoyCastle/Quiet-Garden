import { memo } from 'react'
import type { PlantMood } from '../../lib/types.ts'
import { FLOATING } from './containers/flowers.tsx'
import { closedPath, cos, cutEllipse, leafPath, sin } from './geometry.ts'
import type { Point } from './geometry.ts'
import { Dew, Dust, Shapes, Sway } from './parts.tsx'
import type { Bead, PlantArtProps, Shape } from './parts.tsx'
import { backToFront, petalPath, placePetal } from './petals.ts'
import type { Bloom, PetalProfile } from './petals.ts'
import './WaterLily.css'

const [waterX, waterY] = FLOATING.soil

/** The water is seen at a low angle, so round pads look this much flatter than wide. */
const FLAT = 0.31

interface Pad {
  /** Offset from the middle of the water surface. */
  at: Point
  radius: number
  /** Compass direction of the notch; 90 points toward the viewer. */
  notch: number
}

const FULL_PADS: Pad[] = [
  { at: [-6, -13], radius: 30, notch: 250 },
  { at: [-55, -6], radius: 31, notch: 20 },
  { at: [54, -7], radius: 30, notch: 170 },
  { at: [32, 7], radius: 34, notch: 60 },
  { at: [-34, 8], radius: 36, notch: 105 },
]
const YOUNG_PADS: Pad[] = [
  { at: [33, -6], radius: 26, notch: 160 },
  { at: [-36, -3], radius: 29, notch: 30 },
  { at: [10, 7], radius: 30, notch: 70 },
]
const SPROUT_PADS: Pad[] = [
  { at: [15, -3], radius: 18, notch: 150 },
  { at: [-15, 3], radius: 22, notch: 60 },
]

/** How far the two halves of a pad lift off the water. */
const FOLD: Record<PlantMood, number> = { fresh: 0.05, settled: 0.02, dormant: 0.27 }

function padPoint({ at, radius, notch }: Pad, mood: PlantMood, angle: number, reach: number): Point {
  const out = radius * reach
  const lift = Math.abs(sin(angle)) * out * FOLD[mood]
  return [
    waterX + at[0] + cos(notch + angle) * out,
    waterY + at[1] + sin(notch + angle) * out * FLAT - lift,
  ]
}

const VEINS = [48, 84, 122, 180, 238, 276, 312]

function drawPad(pad: Pad, mood: PlantMood): Shape[] {
  const at = (angle: number, reach: number) => padPoint(pad, mood, angle, reach)
  const rim = Array.from({ length: 12 }, (_, index) => {
    const angle = 15 + index * 30
    return at(angle, 1 + 0.025 * sin(angle * 5 + pad.radius * 20))
  })
  // The half that faces the sun, upper left, is the paler one.
  const side = cos(pad.notch + 90 - 215) > 0 ? 1 : -1
  const half = [32, 60, 90, 120, 150].map((angle) => at(side * angle, 0.9))
  const heart = at(0, 0.1)
  return [
    { d: closedPath([...rim, heart]), fill: 'var(--pad)', ink: true },
    { d: closedPath([heart, ...half, at(180, 0.86)]), fill: 'var(--pad-light)' },
    { d: VEINS.map((angle) => leafPath(heart, at(angle, 0.78), 1.7)).join(''), fill: 'var(--pad-deep)' },
  ]
}

type Tint = 'rose' | 'cream'

interface Blossom {
  tint: Tint
  rings: Ring[]
  /** Offset of its base from the middle of the water surface. */
  at: Point
  size: number
  /** 0 is a tight bud, 1 is wide open. */
  open: number
  roll: number
}

interface Ring {
  count: number
  turn: number
  length: number
  width: number
  /** Elevation when shut and when wide open. */
  shut: number
  wide: number
}

const FULL_RINGS: Ring[] = [
  { count: 8, turn: 22, length: 45, width: 9.6, shut: 48, wide: 10 },
  { count: 7, turn: 4, length: 42, width: 9.2, shut: 52, wide: 36 },
  { count: 5, turn: 30, length: 34, width: 8, shut: 58, wide: 60 },
]
const FEW_RINGS: Ring[] = [
  { count: 7, turn: 13, length: 44, width: 12, shut: 48, wide: 14 },
  { count: 5, turn: 54, length: 38, width: 11, shut: 54, wide: 48 },
]

/** Boat-shaped, with a point. */
const PETAL: PetalProfile = [
  [0, 0.4],
  [0.42, 0.95],
  [0.74, 0.84],
  [1.03, 0.05],
]
const SHEEN: PetalProfile = [
  [0.1, 0.16],
  [0.5, 0.42],
  [0.9, 0.06],
]
const SEPAL: PetalProfile = [
  [0, 0.7],
  [0.5, 1],
  [1, 0.05],
]

const OPENNESS: Record<PlantMood, number> = { fresh: 1.08, settled: 0.86, dormant: 0 }

function bloomOf({ at, roll, open }: Blossom, mood: PlantMood): Bloom {
  const tilt = 14 + 16 * open * OPENNESS[mood]
  return { center: [waterX + at[0], waterY + at[1]], tilt, roll }
}

function drawBlossom(blossom: Blossom, mood: PlantMood): Shape[] {
  const { tint, size } = blossom
  const bloom = bloomOf(blossom, mood)
  const open = blossom.open * OPENNESS[mood]
  const rings = blossom.rings.map((ring, depth) => {
    const elevation = ring.shut + (ring.wide - ring.shut) * open
    const petals = Array.from({ length: ring.count }, (_, index) => ({
      azimuth: ring.turn + (index * 360) / ring.count,
      index,
    }))
    return backToFront(petals).map(({ azimuth, index }) => {
      const placed = placePetal(bloom, {
        azimuth,
        elevation: elevation + (index % 2) * 5,
        curl: 66 - 48 * Math.min(1, open),
        length: ring.length * size * (1 - (index % 3) * 0.035),
        inset: 2.5 * size,
      })
      const width = ring.width * size
      const shade = placed.light - depth * 0.02
      const [deep, base, light] = [`var(--${tint}-deep)`, `var(--${tint})`, `var(--${tint}-light)`]
      const tone = shade > 0.7 ? light : shade > 0.36 ? base : deep
      const sheen = shade > 0.36 ? light : base
      const sunward = cos(azimuth - 50) > 0 ? 1 : -1
      return {
        behind: sin(azimuth) > 0,
        shapes: [
          { d: petalPath(placed, PETAL, width), fill: tone, ink: true },
          { d: petalPath(placed, SHEEN, width, sunward * width * 0.22), fill: sheen },
        ],
      }
    })
  })
  const pick = (behind: boolean) => (ring: (typeof rings)[number]) =>
    ring.filter((petal) => petal.behind === behind).flatMap((petal) => petal.shapes)
  return [
    ...rings.flatMap(pick(true)),
    ...drawStamens(bloom, size, open),
    ...[...rings].reverse().flatMap(pick(false)),
    ...drawSepals(bloom, size, open),
  ]
}

function drawStamens(bloom: Bloom, size: number, open: number): Shape[] {
  const crown = (count: number, turn: number, length: number, lean: number) =>
    Array.from({ length: count }, (_, index) => {
      const { place } = placePetal(bloom, {
        azimuth: turn + (index * 360) / count,
        elevation: lean,
        curl: 20,
        length: length * size * (0.5 + 0.5 * open),
      })
      return leafPath(place(0, 0), place(1, 0), 3.4 * size)
    }).join('')
  return [
    { d: crown(9, 10, 17, 48), fill: 'var(--stamen-deep)' },
    { d: crown(8, 0, 14, 64), fill: 'var(--stamen)' },
  ]
}

/** Green sepals hug a bud and slip out of sight once the blossom opens. */
function drawSepals(bloom: Bloom, size: number, open: number): Shape[] {
  const show = open > 0.3 ? 0.02 : 1
  return [200, 340, 270].map((azimuth, index) => ({
    d: petalPath(
      placePetal(bloom, { azimuth, elevation: 46, curl: 62, length: 30 * size * show, inset: 3 * size * show }),
      SEPAL,
      8 * size * show,
    ),
    fill: ['var(--pad-light)', 'var(--pad-deep)', 'var(--pad)'][index]!,
  }))
}

const FULL_BLOSSOMS: Blossom[] = [
  { tint: 'cream', rings: FEW_RINGS, at: [52, -11], size: 0.76, open: 0.8, roll: 9 },
  { tint: 'rose', rings: FULL_RINGS, at: [-14, -4], size: 1.24, open: 1, roll: -3 },
]
const BUD: Blossom = { tint: 'rose', rings: FULL_RINGS, at: [-3, -5], size: 1, open: 0.16, roll: 5 }

/** A young leaf, still rolled up like a letter. */
function drawScroll(mood: PlantMood): Shape[] {
  const lean = { fresh: 0, settled: 3, dormant: 9 }[mood]
  const base: Point = [waterX + 3, waterY - 3]
  const tip: Point = [waterX + 8 + lean, waterY - 40 + lean]
  return [
    { d: leafPath(base, tip, 15), fill: 'var(--pad)', ink: true },
    { d: leafPath([base[0] - 1, base[1] - 3], [tip[0] - 1, tip[1] + 3], 6, -3), fill: 'var(--pad-light)' },
  ]
}

/** Seed bobbing on the water with a first green tip, and a pad to sleep under. */
function SeedAfloat({ mood }: { mood: PlantMood }) {
  const x = waterX
  const y = waterY + { fresh: 0, settled: 0.6, dormant: 2 }[mood]
  // Flat along the bottom, where it goes under.
  const husk = closedPath([
    [x - 18, waterY + 1],
    [x - 14, y - 9],
    [x - 4, y - 16],
    [x + 9, y - 14],
    [x + 17, y - 6],
    [x + 18, waterY + 2],
    [x + 9, waterY + 5],
    [x - 8, waterY + 5],
  ])
  return (
    <>
      <path
        d={cutEllipse(x, waterY + 4, 33, 9.4, 41, 0.02) + cutEllipse(x, waterY + 4, 29.6, 7.6, 44, 0.02)}
        fillRule="evenodd"
        fill="var(--ripple)"
        opacity="0.6"
      />
      <Shapes
        of={[
          { d: leafPath([x + 4, y - 12], [x + 15, y - 41], 13, 2), fill: 'var(--pad)', ink: true },
          { d: leafPath([x + 4.6, y - 15], [x + 14, y - 38], 5, -0.8), fill: 'var(--pad-light)' },
          { d: husk, fill: 'var(--husk)', ink: true },
          { d: cutEllipse(x - 4.5, y - 7.6, 8.6, 5.4, 43, 0.06), fill: 'var(--husk-light)' },
        ]}
      />
      <g className="plant-blanket" style={{ transformOrigin: `${x + 20}px ${y}px` }}>
        <Shapes of={drawPad({ at: [-3, -7], radius: 23, notch: 40 }, 'settled')} />
      </g>
    </>
  )
}

const DEW: Record<1 | 2 | 3, readonly Bead[]> = {
  1: [[waterX - 24, waterY + 2, 2.2], [waterX + 22, waterY - 5, 1.9]],
  2: [[waterX - 46, waterY - 5, 2.4], [waterX + 20, waterY + 8, 2.4], [waterX + 42, waterY - 8, 2]],
  3: [
    [waterX - 48, waterY + 9, 2.6],
    [waterX - 66, waterY - 7, 2.1],
    [waterX + 42, waterY + 9, 2.6],
    [waterX + 70, waterY - 6, 2.1],
    [waterX - 22, waterY - 30, 2.2],
  ],
}

export const WaterLily = memo(function WaterLily({ stage, mood }: PlantArtProps) {
  if (stage === 0) return <SeedAfloat mood={mood} />
  const pads = stage === 3 ? FULL_PADS : stage === 2 ? YOUNG_PADS : SPROUT_PADS
  const blossoms = stage === 3 ? FULL_BLOSSOMS : stage === 2 ? [BUD] : []
  const flecks = pads.map((pad) => padPoint(pad, 'dormant', 120, 0.5))
  return (
    <Sway from={FLOATING.soil} stiff>
      {pads.map((pad) => (
        <Shapes key={pad.notch} of={drawPad(pad, mood)} />
      ))}
      {stage === 1 && <Shapes of={drawScroll(mood)} />}
      {blossoms.map((blossom, index) => (
        <Sway key={blossom.tint} from={bloomOf(blossom, mood).center} layer={index ? 1 : 2}>
          <Shapes of={drawBlossom(blossom, mood)} />
        </Sway>
      ))}
      <Dew beads={DEW[stage]} />
      <Dust at={flecks} />
    </Sway>
  )
})
