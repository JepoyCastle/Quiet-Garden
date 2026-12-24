import { memo } from 'react'
import type { GrowthStage, PlantMood } from '../../lib/types.ts'
import { cos, cutEllipse, growSpine, leafPath, mix, ribbonPath, sin } from './geometry.ts'
import type { Point } from './geometry.ts'
import { Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, Shape } from './parts.tsx'
import { backToFront, petalPath, placePetal } from './petals.ts'
import type { Bloom, PetalProfile } from './petals.ts'
import { SOIL } from './Pots.tsx'

const [soilX, soilY] = SOIL.succulent

interface Whorl {
  count: number
  length: number
  width: number
  elevation: number
  /** Turns the ring so leaves sit in the gaps of the one below. */
  turn: number
}

interface Rosette {
  center: Point
  whorls: Whorl[]
}

const FULL_ROSETTE: Rosette = {
  center: [soilX - 3, soilY - 12],
  whorls: [
    { count: 9, length: 56, width: 16.5, elevation: 4, turn: 10 },
    { count: 8, length: 48, width: 15.5, elevation: 20, turn: 32 },
    { count: 7, length: 39, width: 13.5, elevation: 36, turn: 8 },
    { count: 5, length: 29, width: 11.5, elevation: 50, turn: 38 },
    { count: 4, length: 19, width: 8, elevation: 66, turn: 62 },
  ],
}

const OFFSETS: Rosette[] = [
  {
    center: [soilX + 46, soilY + 1],
    whorls: [
      { count: 6, length: 18, width: 7.5, elevation: 16, turn: 10 },
      { count: 5, length: 13, width: 6, elevation: 42, turn: 40 },
      { count: 3, length: 8, width: 4, elevation: 66, turn: 20 },
    ],
  },
]

const YOUNG_ROSETTE: Rosette = {
  center: [soilX - 1, soilY - 7],
  whorls: [
    { count: 7, length: 42, width: 14, elevation: 8, turn: 12 },
    { count: 6, length: 33, width: 12, elevation: 28, turn: 38 },
    { count: 5, length: 23, width: 9.5, elevation: 48, turn: 10 },
    { count: 3, length: 14, width: 6.5, elevation: 66, turn: 50 },
  ],
}

const SPROUT_ROSETTE: Rosette = {
  center: [soilX, soilY - 4],
  whorls: [
    { count: 5, length: 25, width: 10.5, elevation: 20, turn: 18 },
    { count: 3, length: 16, width: 8, elevation: 52, turn: 60 },
  ],
}

/** Every rosette is seen from the same height. */
const TILT = 54

/** Leaves spread out in the sun and cup together to sleep. */
const POSTURE: Record<PlantMood, { lift: number; plump: number; reach: number }> = {
  fresh: { lift: -2, plump: 1.05, reach: 1.05 },
  settled: { lift: 5, plump: 1, reach: 0.98 },
  dormant: { lift: 22, plump: 0.94, reach: 0.95 },
}

/** Spoon-shaped, with a small point at the end. */
const LEAF: PetalProfile = [
  [0, 0.34],
  [0.3, 0.6],
  [0.56, 0.93],
  [0.75, 1],
  [0.9, 0.7],
  [0.99, 0.28],
  [1.07, 0.02],
]
/** The sunlit hollow of the spoon; the rest of the leaf shows around it as a darker rim. */
const LEAF_HOLLOW: PetalProfile = [
  [0.04, 0.12],
  [0.3, 0.4],
  [0.56, 0.68],
  [0.74, 0.74],
  [0.88, 0.5],
  [0.98, 0.08],
]
const LEAF_TIP: PetalProfile = [
  [0.93, 0.06],
  [0.91, 0.36],
  [0.9, 0.7],
  [0.99, 0.29],
  [1.07, 0.02],
]

/** Flat paper tones, darkest first. */
const TONES = ['var(--leaf-shade)', 'var(--leaf-deep)', 'var(--leaf)', 'var(--leaf-light)']
const toneAt = (step: number) => TONES[Math.min(3, Math.max(0, Math.round(step)))]!

function drawRosette({ center, whorls }: Rosette, mood: PlantMood): Shape[] {
  const posture = POSTURE[mood]
  const bloom: Bloom = { center, tilt: TILT, roll: 0 }
  return whorls.flatMap((whorl, ring) => {
    const leaves = Array.from({ length: whorl.count }, (_, index) => ({
      azimuth: whorl.turn + (index * 360) / whorl.count + ((index * 37) % 7) - 3,
      size: 1 - ((index * 53) % 9) / 90,
    }))
    return backToFront(leaves).flatMap(({ azimuth, size }) => {
      const placed = placePetal(bloom, {
        azimuth,
        elevation: Math.min(82, whorl.elevation + posture.lift),
        curl: 20,
        length: whorl.length * size * posture.reach,
        inset: 2,
      })
      const width = whorl.width * size * posture.plump
      // Upper-left leaves are sunniest; the heart of the rosette is a little paler.
      const sun = 1.75 + 0.85 * cos(azimuth - 140) + ring * 0.12
      const towardSun = cos(azimuth - 50) > 0 ? 1 : -1
      return [
        { d: petalPath(placed, LEAF, width), fill: toneAt(sun - 1), ink: true },
        {
          d: petalPath(placed, LEAF_HOLLOW, width, towardSun * width * 0.1),
          fill: toneAt(sun),
        },
        { d: petalPath(placed, LEAF_TIP, width), fill: 'var(--blush)' },
      ]
    })
  })
}

function drawStalk(mood: PlantMood): { behind: Shape[]; bells: Shape[] } {
  const nod = { fresh: 64, settled: 82, dormant: 128 }[mood]
  const height = { fresh: 136, settled: 128, dormant: 120 }[mood]
  const spine = growSpine([soilX + 4, soilY - 20], 6, height, (t) => nod * t ** 2.4, 14)
  const bracts = [3, 5, 7]
    .map((index) => {
      const { at, heading } = spine[index]!
      const side = index === 5 ? 1 : -1
      const out = heading + side * 42
      return leafPath(at, [at[0] + sin(out) * 10, at[1] - cos(out) * 10], 5)
    })
    .join('')
  const open = { fresh: 1, settled: 0.7, dormant: 0.15 }[mood]
  const bells = [8, 9.5, 11, 12.5, 14].flatMap((position, index) => {
    const from = spine[Math.floor(position)]!
    const [x, y] = from.at
    const hang = 180 + (index % 2 ? -26 : 20) - from.heading * 0.12
    const size = 15 - index * 1.2
    const place = (along: number, across: number): Point => [
      x + sin(hang) * along * size + cos(hang) * across * size,
      y - cos(hang) * along * size + sin(hang) * across * size,
    ]
    const flare = mix(0.26, 0.52, open)
    return [
      {
        d: ribbonPath(growSpine([x, y], hang, 5, () => 0, 2), () => 1.8),
        fill: 'var(--stalk)',
        ink: true,
      },
      { d: bell(place, flare, 0.42), fill: 'var(--bell)', ink: true },
      { d: bell(place, flare * 0.42, 0.18, -0.2), fill: 'var(--bell-light)' },
      {
        d: cutEllipse(...place(1.28, 0), 2.6 * mix(0.4, 1, open), 1.8 * mix(0.4, 1, open), 81 + index),
        fill: 'var(--bell-heart)',
      },
    ]
  })
  return {
    behind: [
      { d: ribbonPath(spine, (t) => mix(4.4, 2.4, t)), fill: 'var(--stalk)', ink: true },
      { d: bracts, fill: 'var(--blush)', ink: true },
    ],
    bells,
  }
}

type Place = (along: number, across: number) => Point

function bell(place: Place, flare: number, waist: number, shift = 0): string {
  const point = (along: number, across: number) => {
    const [x, y] = place(along, across + shift)
    return `${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return (
    `M${point(0.25, 0)}C${point(0.3, waist)} ${point(0.7, waist)} ${point(1.3, flare)}` +
    `C${point(1.12, flare * 0.6)} ${point(1.42, flare * 0.3)} ${point(1.4, 0)}` +
    `C${point(1.42, -flare * 0.3)} ${point(1.12, -flare * 0.6)} ${point(1.3, -flare)}` +
    `C${point(0.7, -waist)} ${point(0.3, -waist)} ${point(0.25, 0)}Z`
  )
}

/** Succulents start from a single leaf pressed into the soil. */
function drawCutting(mood: PlantMood): Shape[] {
  const x = soilX - 2
  const y = soilY - 2 + { fresh: 0, settled: 1, dormant: 2.5 }[mood]
  const belly = `M${x - 4} ${y}C${x - 15} ${y - 8} ${x - 13} ${y - 23} ${x + 11} ${y - 34}`
  return [
    { d: `${belly}C${x + 15} ${y - 19} ${x + 12} ${y - 6} ${x + 3} ${y}Z`, fill: 'var(--leaf-deep)', ink: true },
    { d: `${belly}C${x + 3} ${y - 21} ${x + 1} ${y - 10} ${x + 1} ${y}Z`, fill: 'var(--leaf-light)' },
    {
      d: `M${x + 11} ${y - 34}C${x + 6.4} ${y - 31.8} ${x + 3} ${y - 29.6} ${x + 0.4} ${y - 27.4}C${x + 4} ${y - 25.6} ${x + 9} ${y - 26} ${x + 12} ${y - 28}Z`,
      fill: 'var(--blush)',
    },
  ]
}

function leafSpots(rosette: Rosette, mood: PlantMood, picks: readonly (readonly [number, number])[]) {
  const { lift, reach } = POSTURE[mood]
  return picks.map(([ring, azimuth]): Point => {
    const whorl = rosette.whorls[Math.min(ring, rosette.whorls.length - 1)]!
    return placePetal(
      { center: rosette.center, tilt: TILT, roll: 0 },
      {
        azimuth,
        elevation: whorl.elevation + lift,
        curl: 20,
        length: whorl.length * reach,
        inset: 2,
      },
    ).place(0.72, 0)
  })
}

const DEW_SPOTS = [[0, 200], [1, 262], [0, 310], [2, 170], [1, 340]] as const
const DUST_SPOTS = [
  [0, 184], [0, 220], [0, 256], [0, 292], [0, 330], [0, 4],
  [1, 208], [1, 244], [1, 300], [1, 160], [2, 270], [2, 200],
] as const

export const Succulent = memo(function Succulent({
  stage,
  mood,
}: {
  stage: GrowthStage
  mood: PlantMood
}) {
  if (stage === 0) {
    return (
      <SeedMound at={SOIL.succulent}>
        <Shapes of={drawCutting(mood)} />
        <Dew beads={[[94, 182, 2.6], [104, 186, 2]]} />
      </SeedMound>
    )
  }
  const rosette = stage === 3 ? FULL_ROSETTE : stage === 2 ? YOUNG_ROSETTE : SPROUT_ROSETTE
  const size = stage === 1 ? 2 : 2.9
  const beads = leafSpots(rosette, 'fresh', stage === 1 ? DEW_SPOTS.slice(0, 2) : DEW_SPOTS).map(
    ([x, y]): Bead => [x, y, size],
  )
  const flecks = leafSpots(rosette, 'dormant', stage === 1 ? DUST_SPOTS.slice(6, 10) : DUST_SPOTS)
  const stalk = stage === 3 ? drawStalk(mood) : null
  return (
    <Sway from={SOIL.succulent} stiff>
      {stage === 3 && OFFSETS.map((offset, index) => (
        <Shapes key={index} of={drawRosette(offset, mood)} />
      ))}
      {stalk && (
        <Sway from={[soilX + 4, soilY - 20]} layer={1}>
          <Shapes of={stalk.behind} />
          <Shapes of={stalk.bells} />
        </Sway>
      )}
      <Shapes of={drawRosette(rosette, mood)} />
      <Dew beads={beads} />
      <Dust at={flecks} />
    </Sway>
  )
})
