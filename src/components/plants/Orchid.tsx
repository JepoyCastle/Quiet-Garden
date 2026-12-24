import { memo } from 'react'
import type { PlantMood } from '../../lib/types.ts'
import { HANGING_BASKET } from './containers/flowers.tsx'
import { closedPath, cos, cutEllipse, growSpine, leafPath, mix, ribbonPath, sin } from './geometry.ts'
import type { Point, SpinePoint } from './geometry.ts'
import { Dew, Dust, Shapes, Sway } from './parts.tsx'
import type { Bead, PlantArtProps, Shape } from './parts.tsx'
import './Orchid.css'

const [barkX, barkY] = HANGING_BASKET.soil

interface Leaf {
  heading: number
  length: number
  width: number
}

/** Broad straps in two fans, the lowest pair last because it lies in front. */
const LEAVES: Record<1 | 2 | 3, Leaf[]> = {
  1: [
    { heading: 24, length: 38, width: 15 },
    { heading: -44, length: 44, width: 17 },
    { heading: 66, length: 36, width: 15 },
  ],
  2: [
    { heading: -30, length: 54, width: 18 },
    { heading: 34, length: 56, width: 18 },
    { heading: -64, length: 62, width: 20 },
    { heading: 70, length: 54, width: 19 },
  ],
  3: [
    { heading: 14, length: 52, width: 18 },
    { heading: -34, length: 70, width: 20 },
    { heading: 40, length: 68, width: 20 },
    { heading: -68, length: 76, width: 22 },
    { heading: 70, length: 70, width: 22 },
  ],
}

const POSTURE: Record<PlantMood, { droop: number; arch: number; reach: number }> = {
  fresh: { droop: 38, arch: 152, reach: 1.01 },
  settled: { droop: 52, arch: 162, reach: 1 },
  dormant: { droop: 74, arch: 184, reach: 0.96 },
}

/** Half-widths from the sheath to the blunt tip. */
const STRAP = [0.5, 0.74, 0.92, 1, 1, 0.94, 0.8, 0.5, 0.06]

function drawLeaf({ heading, length, width }: Leaf, mood: PlantMood): Shape[] {
  const side = heading < 0 ? -1 : 1
  const spine = growSpine(
    [barkX + sin(heading) * 9, barkY - 1],
    heading,
    length,
    (t) => side * POSTURE[mood].droop * t ** 1.3,
    STRAP.length - 1,
  )
  const half = (index: number) => (STRAP[index]! * width) / 2
  // The upper half of the strap, from the fold in the middle to the edge, is in the light.
  const lit = spine.slice(1, 8).map(({ at: [x, y], heading: along }, index): Point => {
    const out = half(index + 1) * 0.82 * -side
    return [x + cos(along) * out, y + sin(along) * out]
  })
  return [
    {
      d: ribbonPath(spine, (t) => half(Math.round(t * (spine.length - 1))) * 2),
      fill: 'var(--leaf)',
      ink: true,
    },
    {
      d: closedPath([...spine.slice(1, 8).map(({ at }) => at), ...lit.reverse()]),
      fill: 'var(--leaf-light)',
    },
    { d: ribbonPath(spine.slice(0, 8), (t) => mix(2.2, 0.8, t)), fill: 'var(--leaf-deep)' },
  ]
}

/** Roots feel their way over the rim and down the slats: [from, first heading, length, turn]. */
const ROOTS: Record<1 | 2 | 3, readonly (readonly [number, number, number, number])[]> = {
  1: [[-12, -88, 40, -92]],
  2: [[-14, -86, 56, -98], [24, 84, 42, 84]],
  3: [[-16, -84, 66, -104], [22, 82, 54, 96], [-2, -120, 48, -40]],
}

function drawRoots(stage: 1 | 2 | 3): Shape[] {
  const spines = ROOTS[stage].map(([x, heading, length, turn]) =>
    growSpine([barkX + x, barkY + 2], heading, length, (t) => turn * t ** 0.8 + 14 * sin(t * 420), 9),
  )
  const all = (paths: string[]) => paths.join('')
  return [
    {
      d: all(spines.map((spine) => ribbonPath(spine, (t) => mix(5, 3.6, t)))),
      fill: 'var(--root-shade)',
      ink: true,
    },
    {
      d: all(
        spines.map((spine) =>
          ribbonPath(
            spine.map((point) => ({ ...point, at: [point.at[0] - 0.7, point.at[1] - 0.5] as const })),
            (t) => mix(2.6, 1.8, t),
          ),
        ),
      ),
      fill: 'var(--root)',
    },
    { d: all(spines.map((spine) => ribbonPath(spine.slice(7), () => 3.4))), fill: 'var(--root-tip)' },
  ]
}

interface Blossom {
  center: Point
  size: number
  roll: number
}

/** Round-ended sepal, wing or lobe growing from the middle of a flower. */
function lobe({ center, size, roll }: Blossom, angle: number, length: number, width: number, start = 0) {
  const heading = angle + roll
  const place = (along: number, across: number): Point => {
    const out = (start + along * length) * size
    const off = across * width * size
    return [
      center[0] + sin(heading) * out + cos(heading) * off,
      center[1] - cos(heading) * out + sin(heading) * off,
    ]
  }
  // Written as steps from the foot and from the tip, which keeps a whole spray of them short.
  const foot = place(0, 0.18)
  const tip = place(1, 0)
  const by = (along: number, across: number, from: Point) => {
    const [x, y] = place(along, across)
    return `${tenth(x - from[0])} ${tenth(y - from[1])}`
  }
  return (
    `M${tenth(foot[0])} ${tenth(foot[1])}` +
    `c${by(0.24, 0.6, foot)} ${by(1.04, 0.8, foot)} ${by(1, 0, foot)}` +
    `c${by(1.04, -0.8, tip)} ${by(0.24, -0.6, tip)} ${by(0, -0.18, tip)}Z`
  )
}

const tenth = (value: number) => String(Math.round(value * 10) / 10)

/** Awake, a moth orchid spreads its two wings; asleep it folds them down in front. */
const WINGS: Record<PlantMood, { angle: number; width: number; length: number }> = {
  fresh: { angle: 76, width: 22, length: 21 },
  settled: { angle: 81, width: 20.5, length: 20 },
  dormant: { angle: 146, width: 14, length: 21 },
}

function drawBlossom(blossom: Blossom, mood: PlantMood): Shape[] {
  const { center: [x, y], size, roll } = blossom
  const { angle, width, length } = WINGS[mood]
  const asleep = mood === 'dormant'
  const sepals = asleep ? [0, 158, -158] : [0, 132, -132]
  const wing = (side: number) => side * angle
  const wings = (turn: number, long: number, wide: number, start: number) =>
    lobe(blossom, wing(1) - turn, long, wide, start) +
    lobe(blossom, wing(-1) + turn, long, wide, start)
  const veins = [1, -1].flatMap((side) =>
    [-17, 0, 17].map((fan) => {
      const heading = wing(side) + fan * (asleep ? 0.4 : 1) + roll
      const from = (reach: number): Point => [
        x + sin(heading) * reach * size,
        y - cos(heading) * reach * size,
      ]
      return leafPath(from(5), from(length * 0.74), 1.5 * size)
    }),
  )
  const show = asleep ? 0.5 : 1
  const chin: Point = [x + sin(roll + 180) * 2.5 * size, y - cos(roll + 180) * 2.5 * size]
  return [
    {
      d: sepals.map((at) => lobe(blossom, at, at === 0 && asleep ? 11 : 21, 13)).join(''),
      fill: 'var(--sepal)',
      ink: true,
    },
    {
      d: sepals.slice(1).map((at) => lobe(blossom, at, 17, 5, 2)).join(''),
      fill: 'var(--sepal-shade)',
    },
    { d: wings(0, length, width, 0), fill: 'var(--wing)', ink: true },
    { d: wings(9, length * 0.86, width * 0.56, 2), fill: 'var(--wing-light)' },
    { d: veins.join(''), fill: 'var(--wing-deep)' },
    {
      d:
        lobe(blossom, 116, 6.4 * show, 6 * show) +
        lobe(blossom, -116, 6.4 * show, 6 * show) +
        lobe(blossom, 180, 11.5 * show, 8.4 * show),
      fill: 'var(--lip)',
      ink: true,
    },
    { d: lobe(blossom, 180, 8 * show, 4 * show, 2), fill: 'var(--lip-light)' },
    {
      d: cutEllipse(chin[0], chin[1] - 1.4 * size, 2.7 * size * show, 2.4 * size * show, 31, 0.04),
      fill: 'var(--heart)',
    },
  ]
}

function drawBud(at: Point, size: number, roll: number): Shape[] {
  const bud: Blossom = { center: at, size, roll }
  return [
    { d: lobe(bud, 180, 13, 13), fill: 'var(--wing)', ink: true },
    { d: lobe(bud, 190, 10, 5, 1), fill: 'var(--wing-light)' },
  ]
}

interface Spray {
  length: number
  /** [step on the stem, side of it, size], from the oldest flower to the tip. */
  flowers: readonly (readonly [step: number, side: number, size: number])[]
  buds: readonly (readonly [step: number, side: number, size: number])[]
}

const SPRAYS: Record<2 | 3, Spray> = {
  2: {
    length: 164,
    flowers: [[10, 1, 0.9]],
    buds: [[13, 1, 1], [15, -1, 0.9], [16, 1, 0.84], [18, -1, 0.72], [20, 1, 0.6]],
  },
  3: {
    length: 224,
    flowers: [
      [16, 1, 0.86],
      [14, -1, 0.92],
      [12, 1, 0.98],
      [10, -1, 1.02],
      [8, 1, 1.08],
      [6, -1, 1.08],
    ],
    buds: [[18, 1, 0.86], [19, -1, 0.72], [20, 1, 0.6]],
  },
}

const STEPS = 20

function spraySpine({ length }: Spray, mood: PlantMood): SpinePoint[] {
  const { arch, reach } = POSTURE[mood]
  return growSpine([barkX - 6, barkY - 2], -30, length * reach, (t) => arch * t ** 1.45, STEPS)
}

/** Where a flower or bud sits: a short stalk away from the stem. */
function perch(spine: readonly SpinePoint[], step: number, side: number, out: number): Point {
  const { at: [x, y], heading } = spine[step]!
  return [x + cos(heading) * side * out, y + sin(heading) * side * out + 2]
}

function drawSpray(spray: Spray, mood: PlantMood): { stem: Shape[]; blossoms: Shape[] } {
  const spine = spraySpine(spray, mood)
  const stalks = [...spray.flowers, ...spray.buds].map(([step, side, size]) =>
    leafPath(spine[step]!.at, perch(spine, step, side, 11 * size), 3.4, 1),
  )
  const nod = mood === 'dormant' ? 14 : 0
  return {
    stem: [
      { d: stalks.join(''), fill: 'var(--stem)', ink: true },
      { d: ribbonPath(spine, (t) => mix(4.6, 2, t)), fill: 'var(--stem)', ink: true },
      {
        d: ribbonPath(
          spine.map((point) => ({ ...point, at: [point.at[0] - 0.6, point.at[1] - 0.3] as const })),
          (t) => mix(2, 0.8, t),
        ),
        fill: 'var(--stem-light)',
      },
    ],
    blossoms: [
      ...spray.buds.flatMap(([step, side, size]) =>
        drawBud(perch(spine, step, side, 9 * size), size, side * -18 - nod),
      ),
      ...spray.flowers.flatMap(([step, side, size]) =>
        drawBlossom({ center: perch(spine, step, side, 12 * size), size, roll: side * 9 + nod }, mood),
      ),
    ],
  }
}

/** A side shoot with two stubby leaves, set on the bark with its first roots showing. */
function drawCutting(mood: PlantMood): Shape[] {
  const droop = { fresh: 0, settled: 5, dormant: 18 }[mood]
  const leaf = (heading: number, length: number, width: number): Shape[] => {
    const base: Point = [barkX + sin(heading) * 3, barkY - 3]
    const lean = heading + Math.sign(heading) * droop
    const tip: Point = [base[0] + sin(lean) * length, base[1] - cos(lean) * length]
    const bend = heading < 0 ? 2.4 : -2.4
    return [
      { d: leafPath(base, tip, width, bend), fill: 'var(--leaf)', ink: true },
      { d: leafPath(base, tip, width * 0.4, bend * 2), fill: 'var(--leaf-light)' },
    ]
  }
  const roots = [[-1, -96, 24], [1, 98, 20], [1, 150, 13]] as const
  const spines = roots.map(([side, heading, length]) =>
    growSpine([barkX + side * 3, barkY - 2], heading, length, (t) => side * 34 * t, 5),
  )
  return [
    {
      d: spines.map((spine) => ribbonPath(spine, (t) => mix(4.6, 3.2, t))).join(''),
      fill: 'var(--root)',
      ink: true,
    },
    ...leaf(34, 27, 16),
    ...leaf(-30, 35, 17),
  ]
}

export const Orchid = memo(function Orchid({ stage, mood }: PlantArtProps) {
  if (stage === 0) {
    return (
      <>
        <Shapes of={drawCutting(mood)} />
        <Dew beads={[[barkX - 12, barkY - 24, 2.4], [barkX + 11, barkY - 17, 2]]} />
        <Dust at={[[barkX - 13, barkY - 16], [barkX + 12, barkY - 11]]} />
      </>
    )
  }
  const spray = stage === 1 ? null : SPRAYS[stage]
  const drawn = spray && drawSpray(spray, mood)
  const petals = spray ? spraySpine(spray, 'fresh') : []
  const beads: Bead[] = [
    [barkX - 24, barkY - 24, 2.3],
    [barkX + 25, barkY - 19, 2.1],
    ...(spray?.flowers ?? []).filter((_, index) => index % 2 === 0).map(([step, side, size]): Bead => {
      const [x, y] = perch(petals, step, side, 12 * size)
      return [x - 13 * size, y - 5 * size, 2.2]
    }),
  ]
  return (
    <Sway from={HANGING_BASKET.soil} stiff>
      <Shapes of={drawRoots(stage)} />
      {drawn && (
        <Sway from={HANGING_BASKET.soil} layer={1}>
          <Shapes of={drawn.stem} />
        </Sway>
      )}
      {LEAVES[stage].map((leaf) => (
        <Shapes key={leaf.heading} of={drawLeaf(leaf, mood)} />
      ))}
      {drawn && (
        <Sway from={HANGING_BASKET.soil} layer={1}>
          <Shapes of={drawn.blossoms} />
        </Sway>
      )}
      <Dew beads={beads} />
      <Dust at={[[barkX - 26, barkY - 22], [barkX + 28, barkY - 18], [barkX - 40, barkY - 18]]} />
    </Sway>
  )
})
