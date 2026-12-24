import { memo } from 'react'
import type { GrowthStage, PlantMood } from '../../lib/types.ts'
import {
  cos,
  cutEllipse,
  growSpine,
  leafPath,
  mix,
  ribbonPath,
  sin,
} from './geometry.ts'
import type { Point, SpinePoint } from './geometry.ts'
import { contour, Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, Shape } from './parts.tsx'
import { SOIL } from './Pots.tsx'

const [soilX, soilY] = SOIL.fern

/** How a mood changes every frond: where it points, how far it arches, how folded it is. */
interface Posture {
  splay: number
  arch: number
  reach: number
  fold: number
  /** Extra turn at the very tip, so sleeping fronds tuck their ends in. */
  tuck: number
}

const POSTURE: Record<PlantMood, Posture> = {
  fresh: { splay: 0.92, arch: 0.84, reach: 1.05, fold: 0, tuck: 0 },
  settled: { splay: 1, arch: 1, reach: 1, fold: 0.14, tuck: 0 },
  dormant: { splay: 1.08, arch: 1.1, reach: 0.96, fold: 0.7, tuck: 110 },
}

type Depth = 'back' | 'middle' | 'front'

const LAYERS = [
  ['back', 0],
  ['middle', 1],
  ['front', 2],
] as const

/** Upper leaflets catch the light, lower ones sit in their own shade. */
const TONES: Record<Depth, { upper: string; lower: string; rib: string }> = {
  back: { upper: 'var(--leaf-deep)', lower: 'var(--leaf-shade)', rib: 'var(--leaf-shade)' },
  middle: { upper: 'var(--leaf)', lower: 'var(--leaf-deep)', rib: 'var(--leaf-shade)' },
  front: { upper: 'var(--leaf-light)', lower: 'var(--leaf)', rib: 'var(--leaf-deep)' },
}

/** Distance between neighbouring leaflets along a frond. */
const LEAFLET_SPACING = 10.5

interface Frond {
  depth: Depth
  /** Degrees from upright; negative leans left. */
  heading: number
  length: number
  arch: number
  leaflet: number
}

const FULL_FRONDS: Frond[] = [
  { depth: 'back', heading: 5, length: 146, arch: 40, leaflet: 26 },
  { depth: 'back', heading: -20, length: 148, arch: -56, leaflet: 26 },
  { depth: 'back', heading: 30, length: 128, arch: 66, leaflet: 26 },
  { depth: 'back', heading: -45, length: 110, arch: -58, leaflet: 25 },
  { depth: 'middle', heading: 54, length: 97, arch: 76, leaflet: 24 },
  { depth: 'middle', heading: -8, length: 118, arch: -66, leaflet: 24 },
  { depth: 'middle', heading: -60, length: 91, arch: -78, leaflet: 23 },
  { depth: 'middle', heading: 22, length: 104, arch: 84, leaflet: 23 },
  { depth: 'front', heading: 70, length: 74, arch: 92, leaflet: 20 },
  { depth: 'front', heading: -36, length: 80, arch: -104, leaflet: 21 },
  { depth: 'front', heading: 34, length: 60, arch: 122, leaflet: 18 },
  { depth: 'front', heading: -74, length: 62, arch: -96, leaflet: 18 },
]

const YOUNG_FRONDS: Frond[] = [
  { depth: 'back', heading: 8, length: 88, arch: 46, leaflet: 19 },
  { depth: 'back', heading: -24, length: 78, arch: -56, leaflet: 18 },
  { depth: 'middle', heading: 46, length: 72, arch: 70, leaflet: 18 },
  { depth: 'middle', heading: -54, length: 62, arch: -76, leaflet: 17 },
  { depth: 'front', heading: 22, length: 48, arch: 100, leaflet: 15 },
]

function frondSpine(frond: Frond, mood: PlantMood): SpinePoint[] {
  const posture = POSTURE[mood]
  const side = frond.heading < 0 ? -1 : 1
  return growSpine(
    [soilX + sin(frond.heading) * 9, soilY + (frond.depth === 'back' ? -2 : 2)],
    frond.heading * posture.splay,
    frond.length * posture.reach,
    (t) => frond.arch * posture.arch * t ** 1.4 + side * posture.tuck * t ** 7,
    Math.round(frond.length / LEAFLET_SPACING),
  )
}

/** Leaflets along one side, joined into a single path. */
function leaflets(frond: Frond, spine: SpinePoint[], side: 1 | -1, fold: number): string {
  return spine
    .slice(1)
    .map(({ at, heading, t }, index) => {
      const taper = t < 0.36 ? mix(0.42, 1, t / 0.36) : 1 - ((t - 0.36) / 0.7) ** 1.35
      const uneven = 1 + (((index * 29) % 7) - 3) * 0.018
      const length = frond.leaflet * Math.max(0.14, taper) * uneven * mix(1, 0.84, fold)
      const direction = heading + side * mix(70, 30, fold) * mix(1, 0.55, t ** 3)
      const tip: Point = [at[0] + sin(direction) * length, at[1] - cos(direction) * length]
      const width = LEAFLET_SPACING * mix(1, 0.86, fold) * mix(1, 0.72, t ** 2)
      return leafPath(at, tip, width, -side * length * 0.13)
    })
    .join('')
}

function drawFrond(frond: Frond, mood: PlantMood): Shape[] {
  const { upper, lower, rib } = TONES[frond.depth]
  const spine = frondSpine(frond, mood)
  const { fold } = POSTURE[mood]
  const upSide = frond.heading > 0 ? -1 : 1
  const pieces: Shape[] = [
    { d: leaflets(frond, spine, upSide === 1 ? -1 : 1, fold), fill: lower },
    { d: leaflets(frond, spine, upSide, fold), fill: upper },
    { d: ribbonPath(spine, (t) => mix(3.2, 1.4, t)), fill: rib },
  ]
  return [contour(pieces), ...pieces]
}

interface Fiddlehead {
  base: Point
  heading: number
  stem: number
  coil: number
  thickness: number
}

const FIDDLEHEADS: Fiddlehead[] = [
  { base: [105, 183], heading: 14, stem: 27, coil: 6.4, thickness: 6.2 },
  { base: [96, 184], heading: -10, stem: 42, coil: 8, thickness: 7.4 },
  { base: [88, 186], heading: -30, stem: 17, coil: 5, thickness: 5.2 },
]

/** Turns in the crozier: it loosens as it wakes and tucks in to sleep. */
const COIL_TURNS: Record<PlantMood, number> = { fresh: 1.05, settled: 1.35, dormant: 1.6 }

function drawFiddlehead(head: Fiddlehead, mood: PlantMood): Shape[] {
  const turn = head.heading > 0 ? 1 : -1
  const lean = { fresh: 0.6, settled: 1, dormant: 2 }[mood]
  const height = { fresh: 1.14, settled: 1, dormant: 0.86 }[mood]
  const stem = growSpine(
    head.base,
    head.heading * lean,
    head.stem * height,
    (t) => -turn * 14 * lean * t ** 1.4,
    8,
  )
  const top = stem[stem.length - 1]!
  const coilSteps = 20
  const spine = stem.map((point) => ({ ...point, t: point.t * 0.45 }))
  let { at, heading } = top
  for (let i = 1; i <= coilSteps; i++) {
    const t = i / coilSteps
    const radius = head.coil * mix(1.25, 0.28, t ** 0.8)
    const step = (radius * COIL_TURNS[mood] * 2 * Math.PI) / coilSteps
    heading += (turn * COIL_TURNS[mood] * 360) / coilSteps
    at = [at[0] + sin(heading) * step, at[1] - cos(heading) * step]
    spine.push({ at, heading, t: 0.45 + t * 0.55 })
  }
  const width = (t: number) => head.thickness * (t < 0.3 ? 0.8 : mix(1, 0.55, (t - 0.3) / 0.7))
  const buds = spine
    .filter((_, index) => index > 6 && index < 24 && index % 2 === 0)
    .map(({ at: [x, y], heading: h, t }) => {
      const out = h - turn * 90
      const gap = width(t) * 0.22
      const root: Point = [x + sin(out) * gap, y - cos(out) * gap]
      const direction = out + turn * 34
      const reach = head.thickness * 0.95
      return leafPath(
        root,
        [root[0] + sin(direction) * reach, root[1] - cos(direction) * reach],
        head.thickness * 0.72,
      )
    })
    .join('')
  const glow = spine.slice(1, -4).map((point): SpinePoint => {
    const shift = -width(point.t) * 0.2
    return {
      ...point,
      at: [point.at[0] + cos(point.heading) * shift, point.at[1] + sin(point.heading) * shift],
    }
  })
  return [
    { d: buds, fill: 'var(--leaf-deep)', ink: true },
    { d: ribbonPath(spine, width), fill: 'var(--leaf)', ink: true },
    { d: ribbonPath(glow, (t) => width(t) * 0.32), fill: 'var(--leaf-light)' },
  ]
}

/** A papery brown knuckle with the first green curl peeping out. */
function drawCrown(mood: PlantMood): Shape[] {
  const sink = { fresh: 0, settled: 1, dormant: 2.5 }[mood]
  const [x, y] = [soilX - 1, soilY - 11 + sink]
  const scale = (dx: number, dy: number, heading: number, length: number) =>
    leafPath(
      [x + dx, y + dy],
      [x + dx + sin(heading) * length, y + dy - cos(heading) * length],
      length * 0.62,
    )
  const curl = drawFiddlehead(
    {
      base: [x + 1, y - 2],
      heading: -8,
      stem: { fresh: 11, settled: 8, dormant: 7 }[mood],
      coil: 3.6,
      thickness: 5,
    },
    'settled',
  )
  return [
    ...curl,
    { d: cutEllipse(x, y, 11, 8.6, 71, 0.06), fill: 'var(--husk-deep)', ink: true },
    { d: cutEllipse(x - 2, y - 0.6, 8, 6.4, 72, 0.08), fill: 'var(--husk)' },
    {
      d: [scale(-8, 3, -14, 10), scale(-2, 4, 4, 11), scale(4, 4, 12, 9)].join(''),
      fill: 'var(--husk-light)',
    },
  ]
}

function pointOn(frond: Frond, mood: PlantMood, t: number): Point {
  const spine = frondSpine(frond, mood)
  return spine[Math.round(t * (spine.length - 1))]!.at
}

export const Fern = memo(function Fern({ stage, mood }: { stage: GrowthStage; mood: PlantMood }) {
  if (stage === 0) {
    return (
      <SeedMound at={SOIL.fern}>
        <Shapes of={drawCrown(mood)} />
        <Dew beads={[[93, 169, 2.6], [106, 173, 2]]} />
      </SeedMound>
    )
  }
  if (stage === 1) {
    return (
      <Sway from={SOIL.fern}>
        {FIDDLEHEADS.map((head, index) => (
          <Shapes key={index} of={drawFiddlehead(head, mood)} />
        ))}
        <Dew beads={[[84, 142, 2.6], [112, 160, 2.2], [97, 163, 1.8]]} />
        <Dust at={[[84, 144], [90, 134], [112, 158], [96, 166]]} />
      </Sway>
    )
  }
  const fronds = stage === 2 ? YOUNG_FRONDS : FULL_FRONDS
  const beads = fronds
    .filter((frond) => frond.depth !== 'back')
    .slice(0, 5)
    .map((frond, index): Bead => [...pointOn(frond, 'fresh', 0.5 + index * 0.08), 2.7])
  const flecks = fronds.flatMap((frond) => [
    pointOn(frond, 'dormant', 0.42),
    pointOn(frond, 'dormant', 0.68),
  ])
  return (
    <>
      {LAYERS.map(([depth, layer]) => (
        <Sway key={depth} from={SOIL.fern} layer={layer}>
          {fronds
            .filter((frond) => frond.depth === depth)
            .map((frond) => (
              <Shapes key={frond.heading} of={drawFrond(frond, mood)} />
            ))}
          {depth === 'front' && (
            <>
              <Dew beads={beads} />
              <Dust at={flecks} />
            </>
          )}
        </Sway>
      ))}
    </>
  )
})
