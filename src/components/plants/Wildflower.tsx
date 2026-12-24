import { memo } from 'react'
import type { GrowthStage, PlantMood } from '../../lib/types.ts'
import { cos, cutEllipse, growSpine, leafPath, mix, ribbonPath, sin } from './geometry.ts'
import type { Point, SpinePoint } from './geometry.ts'
import { contour, Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, Shape } from './parts.tsx'
import { backToFront, petalPath, placePetal } from './petals.ts'
import type { Bloom, PetalProfile, PlacedPetal } from './petals.ts'
import { SOIL } from './Pots.tsx'

const [soilX, soilY] = SOIL.wildflower

type BloomKind = 'poppy' | 'cornflower' | 'daisy'

interface Stem {
  bloom: BloomKind
  /** Offset of the stem's foot from the middle of the pot. */
  foot: number
  heading: number
  length: number
  arch: number
  size: number
  layer: 0 | 1 | 2
}

const FULL_STEMS: Stem[] = [
  { bloom: 'cornflower', foot: 4, heading: 9, length: 121, arch: 12, size: 0.92, layer: 0 },
  { bloom: 'daisy', foot: -8, heading: -31, length: 100, arch: -10, size: 1, layer: 0 },
  { bloom: 'poppy', foot: 8, heading: 33, length: 96, arch: 16, size: 0.92, layer: 1 },
  { bloom: 'poppy', foot: -3, heading: -9, length: 106, arch: -9, size: 1.18, layer: 2 },
  { bloom: 'cornflower', foot: -9, heading: -44, length: 72, arch: -26, size: 0.86, layer: 1 },
  { bloom: 'daisy', foot: 5, heading: 17, length: 70, arch: 16, size: 1.02, layer: 2 },
]

const YOUNG_STEMS: Stem[] = [
  { bloom: 'cornflower', foot: 4, heading: 17, length: 74, arch: 14, size: 1.06, layer: 0 },
  { bloom: 'daisy', foot: -6, heading: -29, length: 58, arch: -14, size: 1.02, layer: 1 },
  { bloom: 'poppy', foot: -1, heading: -5, length: 88, arch: -8, size: 1.28, layer: 2 },
]

/** Stems stand tall after water and nod off at the very tip when asleep. */
const POSTURE: Record<PlantMood, { splay: number; reach: number; nod: number }> = {
  fresh: { splay: 0.94, reach: 1.05, nod: 0 },
  settled: { splay: 1, reach: 0.98, nod: 10 },
  dormant: { splay: 1, reach: 0.96, nod: 96 },
}

function stemSpine(stem: Stem, mood: PlantMood): SpinePoint[] {
  const { splay, reach, nod } = POSTURE[mood]
  const side = stem.heading < 0 ? -1 : 1
  return growSpine(
    [soilX + stem.foot, soilY],
    stem.heading * splay,
    stem.length * reach,
    (t) => stem.arch * splay * t ** 1.5 + side * nod * t ** 5,
    16,
  )
}

interface OpenPose {
  /** How far the petals stand up from flat. */
  elevation: number
  tilt: number
  reach: number
}

const POPPY_POSE: Record<PlantMood, OpenPose> = {
  fresh: { elevation: 14, tilt: 60, reach: 1.08 },
  settled: { elevation: 28, tilt: 56, reach: 0.96 },
  dormant: { elevation: 66, tilt: 14, reach: 0.95 },
}
const CORNFLOWER_POSE: Record<PlantMood, OpenPose> = {
  fresh: { elevation: 16, tilt: 62, reach: 1.08 },
  settled: { elevation: 34, tilt: 52, reach: 0.96 },
  dormant: { elevation: 66, tilt: 14, reach: 0.98 },
}
const DAISY_POSE: Record<PlantMood, OpenPose> = {
  fresh: { elevation: 2, tilt: 62, reach: 1.08 },
  settled: { elevation: 20, tilt: 54, reach: 0.96 },
  dormant: { elevation: 66, tilt: 14, reach: 1.02 },
}

const POPPY_PETAL: PetalProfile = [
  [0, 0.16],
  [0.26, 0.62],
  [0.6, 1],
  [0.88, 0.9],
  [1, 0.5],
  [0.95, 0.12],
]
const POPPY_BLOTCH: PetalProfile = [
  [0, 0.14],
  [0.2, 0.36],
  [0.36, 0.3],
  [0.42, 0.06],
]
const CORNFLOWER_PETAL: PetalProfile = [
  [0, 0.12],
  [0.5, 0.36],
  [0.96, 1],
  [0.84, 0.62],
  [1.1, 0.36],
  [0.86, 0.1],
]
const DAISY_PETAL: PetalProfile = [
  [0, 0.4],
  [0.45, 0.86],
  [0.82, 1],
  [1, 0.42],
]

const tone = (kind: BloomKind, light: number) =>
  light > 0.72 ? `var(--${kind}-light)` : light > 0.4 ? `var(--${kind})` : `var(--${kind}-deep)`

/** Green cup that shows once the petals have folded. */
function calyx(bloom: Bloom, size: number, mood: PlantMood): Shape[] {
  const show = { fresh: 0.05, settled: 0.05, dormant: 1 }[mood]
  return [200, 270, 340].map((azimuth, index) => ({
    d: petalPath(
      placePetal(bloom, { azimuth, elevation: 68, curl: 26, length: 9 * size * show, inset: 2.4 * show }),
      DAISY_PETAL,
      4.4 * size * show,
    ),
    fill: index === 0 ? 'var(--stem-light)' : index === 1 ? 'var(--stem)' : 'var(--stem-deep)',
  }))
}

function ring(count: number, turn: number): { azimuth: number }[] {
  return backToFront(
    Array.from({ length: count }, (_, index) => ({ azimuth: turn + (index * 360) / count })),
  )
}

function heart(bloom: Bloom, radius: number, lift: number, colors: [string, string], show: number) {
  const { place } = placePetal(bloom, { azimuth: 90, elevation: 90, curl: 0, length: 1 })
  const [x, y] = place(lift * show, 0)
  const flat = mix(0.5, 1, sin(bloom.tilt))
  const r = Math.max(0.2, radius * show)
  return [
    { d: cutEllipse(x, y, r, r * flat, 91, 0.05), fill: colors[1] },
    { d: cutEllipse(x - r * 0.18, y - r * 0.22, r * 0.72, r * 0.62 * flat, 92, 0.08), fill: colors[0] },
  ]
}

function drawPoppy(bloom: Bloom, size: number, mood: PlantMood): Shape[] {
  const { elevation, reach } = POPPY_POSE[mood]
  const petals = backToFront([{ azimuth: 96 }, { azimuth: 24 }, { azimuth: 166 }, { azimuth: 238 }, { azimuth: 308 }])
  const placed = petals.map(({ azimuth }, index): PlacedPetal & { index: number } => ({
    ...placePetal(bloom, {
      azimuth,
      elevation: elevation + (index % 2) * 5,
      curl: mood === 'dormant' ? 34 : 8,
      length: 24 * size * reach,
      inset: 1,
    }),
    index,
  }))
  const width = 14.5 * size * (mood === 'dormant' ? 0.68 : 1)
  const paint = (petal: PlacedPetal & { index: number }): Shape[] => [
    { d: petalPath(petal, POPPY_PETAL, width), fill: tone('poppy', petal.light - (petal.index % 2) * 0.16), ink: true },
    { d: petalPath(petal, POPPY_BLOTCH, width * (mood === 'dormant' ? 0.3 : 0.8)), fill: 'var(--poppy-heart)' },
  ]
  const show = mood === 'dormant' ? 0.05 : 1
  return [
    ...placed.flatMap(paint),
    ...heart(bloom, 5 * size, 3, ['var(--daisy-heart)', 'var(--poppy-heart)'], show),
  ]
}

function drawCornflower(bloom: Bloom, size: number, mood: PlantMood): Shape[] {
  const { elevation, reach } = CORNFLOWER_POSE[mood]
  const narrow = mood === 'dormant' ? 0.55 : 1
  const outer = ring(9, 12).map(({ azimuth }, index) => {
    const petal = placePetal(bloom, {
      azimuth,
      elevation: elevation + (index % 3) * 4,
      curl: mood === 'dormant' ? 30 : -6,
      length: 21 * size * reach,
      inset: 2,
    })
    return {
      d: petalPath(petal, CORNFLOWER_PETAL, 7.6 * size * narrow),
      fill: tone('cornflower', petal.light - (index % 2) * 0.2),
    }
  })
  const inner = ring(7, 30).map(({ azimuth }, index) => ({
    d: petalPath(
      placePetal(bloom, {
        azimuth,
        elevation: Math.min(84, elevation + 30),
        curl: 0,
        length: 10.5 * size * (mood === 'dormant' ? 0.3 : 1),
        inset: 0.5,
      }),
      DAISY_PETAL,
      1.7 * size,
    ),
    fill: index % 2 ? 'var(--cornflower-heart)' : 'var(--cornflower-deep)',
  }))
  return [contour(outer), ...outer, ...inner]
}

function drawDaisy(bloom: Bloom, size: number, mood: PlantMood): Shape[] {
  const { elevation, reach } = DAISY_POSE[mood]
  const petals = ring(13, 8).map(({ azimuth }, index) => {
    const petal = placePetal(bloom, {
      azimuth,
      elevation: elevation + (index % 2) * 6,
      curl: mood === 'dormant' ? 34 : 6,
      length: (17.5 + (index % 3)) * size * reach,
      inset: 3 * size,
    })
    return {
      d: petalPath(petal, DAISY_PETAL, 3.7 * size),
      fill: tone('daisy', petal.light - (index % 2) * 0.3),
    }
  })
  const show = mood === 'dormant' ? 0.05 : 1
  return [
    contour(petals),
    ...petals,
    ...heart(bloom, 7 * size, 2, ['var(--daisy-heart)', 'var(--daisy-heart-deep)'], show),
  ]
}

const DRAW: Record<BloomKind, (bloom: Bloom, size: number, mood: PlantMood) => Shape[]> = {
  poppy: drawPoppy,
  cornflower: drawCornflower,
  daisy: drawDaisy,
}

const TILT: Record<BloomKind, Record<PlantMood, OpenPose>> = {
  poppy: POPPY_POSE,
  cornflower: CORNFLOWER_POSE,
  daisy: DAISY_POSE,
}

/** A bud: petals still wrapped in green, showing a little colour. */
function drawBud(kind: BloomKind, tip: SpinePoint, size: number, mood: PlantMood): Shape[] {
  const bloom: Bloom = { center: tip.at, tilt: 14, roll: tip.heading }
  const peek = { fresh: 1.12, settled: 0.94, dormant: 1.02 }[mood]
  const plump = { fresh: 1.14, settled: 1.05, dormant: 1.12 }[mood]
  const petals = ring(5, 18).map(({ azimuth }) => {
    const petal = placePetal(bloom, {
      azimuth,
      elevation: 60,
      curl: 44,
      length: 24 * size * peek,
      inset: 2,
    })
    return {
      d: petalPath(petal, DAISY_PETAL, 5.6 * size * plump),
      fill: tone(kind, petal.light),
    }
  })
  const sepals = ring(5, -18).map(({ azimuth }) => {
    const sepal = placePetal(bloom, {
      azimuth,
      elevation: 50,
      curl: 62,
      length: (mood === 'dormant' ? 13.5 : 16) * size,
      inset: 1.5,
    })
    return {
      d: petalPath(sepal, DAISY_PETAL, 5.2 * size * plump),
      fill:
        sepal.light > 0.5
          ? 'var(--stem-light)'
          : sepal.light > 0.16
            ? 'var(--stem)'
            : 'var(--stem-deep)',
    }
  })
  return [contour([...petals, ...sepals]), ...petals, ...sepals]
}

/** Slim leaf with a lighter upper half. */
function lance(base: Point, heading: number, length: number, width: number): Shape[] {
  const tip: Point = [base[0] + sin(heading) * length, base[1] - cos(heading) * length]
  const bend = (heading > 0 ? -1 : 1) * length * 0.12
  return [
    { d: leafPath(base, tip, width, bend), fill: 'var(--stem)', ink: true },
    { d: leafPath(base, tip, width * 0.5, bend * 1.7), fill: 'var(--stem-light)' },
  ]
}

function drawStem(stem: Stem, mood: PlantMood, budded: boolean): Shape[] {
  const spine = stemSpine(stem, mood)
  const tip = spine[spine.length - 1]!
  const droop = { fresh: 0, settled: 8, dormant: 26 }[mood]
  const leaves = [4, 7, 10].flatMap((position, index) => {
    const { at, heading } = spine[position]!
    const side = (index % 2 === 0) === stem.heading < 0 ? 1 : -1
    return lance(at, heading + side * (44 + droop), (21 - index * 3.5) * (stem.length / 100 + 0.1), 6.5)
  })
  const shapes: Shape[] = [
    ...leaves,
    { d: ribbonPath(spine, (t) => mix(3.6, 2.4, t)), fill: 'var(--stem-deep)', ink: true },
    {
      d: ribbonPath(
        spine.map((point) => ({ ...point, at: [point.at[0] - 0.5, point.at[1]] as const })),
        (t) => mix(1.6, 1, t),
      ),
      fill: 'var(--stem-light)',
    },
  ]
  if (budded) return [...shapes, ...drawBud(stem.bloom, tip, stem.size, mood)]
  // Folded blooms are slim, so they are drawn a little larger to stay easy to see.
  const size = stem.size * (mood === 'dormant' ? 1.22 : 1)
  const bloom: Bloom = {
    center: tip.at,
    tilt: TILT[stem.bloom][mood].tilt,
    roll: mood === 'dormant' ? tip.heading : tip.heading * 0.6,
  }
  return [
    ...shapes,
    ...DRAW[stem.bloom](bloom, size, mood),
    ...calyx(bloom, size, mood),
  ]
}

/** Leaves around the foot of the plant. */
function drawFoliage(stage: GrowthStage, mood: PlantMood): { back: Shape[]; front: Shape[] } {
  const droop = { fresh: 0.92, settled: 1, dormant: 1.16 }[mood]
  const reach = stage === 3 ? 1 : 0.78
  const tuft = (headings: number[], length: number) =>
    headings.flatMap((heading, index) =>
      lance(
        [soilX + sin(heading) * 13, soilY + (index % 2) * 2],
        heading * droop,
        (length - Math.abs(heading) * 0.12 + (index % 3) * 4) * reach,
        9 * reach,
      ),
    )
  return { back: tuft([-58, -24, 12, 48], 48), front: tuft([-82, -40, 34, 76], 34) }
}

function drawSprout(mood: PlantMood): Shape[] {
  const spine = growSpine(
    [soilX, soilY],
    4,
    { fresh: 44, settled: 39, dormant: 36 }[mood],
    (t) => ({ fresh: -8, settled: -4, dormant: 22 })[mood] * t ** 1.5,
    10,
  )
  const top = spine[spine.length - 1]!
  const spread = { fresh: 74, settled: 60, dormant: 20 }[mood]
  const middle = spine[6]!
  const seedLeaf = (side: 1 | -1): Shape[] => {
    const heading = middle.heading + side * mix(spread, 74, 0.35)
    const tip: Point = [middle.at[0] + sin(heading) * 21, middle.at[1] - cos(heading) * 21]
    return [
      { d: leafPath(middle.at, tip, 15, -side * 3), fill: 'var(--stem)', ink: true },
      { d: leafPath(middle.at, tip, 7, -side * 5), fill: 'var(--stem-light)' },
    ]
  }
  return [
    { d: ribbonPath(spine, (t) => mix(4.4, 3, t)), fill: 'var(--stem-deep)', ink: true },
    ...seedLeaf(-1),
    ...seedLeaf(1),
    ...lance(top.at, top.heading - spread * 0.62, 19, 8),
    ...lance(top.at, top.heading + spread * 0.62, 17, 8),
  ]
}

function drawSeed(mood: PlantMood): Shape[] {
  const sink = { fresh: 0, settled: 1, dormant: 2.5 }[mood]
  const base: Point = [soilX - 7, soilY - 2 + sink]
  const tip: Point = [soilX + 9, soilY - 28 + sink]
  const stripe = (offset: number, width: number) =>
    leafPath([base[0] + offset * 0.4, base[1] - 3], [tip[0] - 1, tip[1] + 3], width, offset)
  return [
    { d: leafPath(base, tip, 19), fill: 'var(--husk-deep)', ink: true },
    { d: stripe(-5, 5.4) + stripe(4.4, 3.6), fill: 'var(--husk-light)' },
    { d: stripe(-0.4, 2.8), fill: 'var(--husk-light)' },
  ]
}

export const Wildflower = memo(function Wildflower({
  stage,
  mood,
}: {
  stage: GrowthStage
  mood: PlantMood
}) {
  if (stage === 0) {
    return (
      <SeedMound at={SOIL.wildflower}>
        <Shapes of={drawSeed(mood)} />
        <Dew beads={[[101, 149, 2.6], [90, 157, 2]]} />
      </SeedMound>
    )
  }
  if (stage === 1) {
    return (
      <Sway from={SOIL.wildflower}>
        <Shapes of={drawSprout(mood)} />
        <Dew beads={[[87, 135, 2.4], [113, 137, 2], [96, 118, 1.8]]} />
        <Dust at={[[96, 128], [106, 130], [103, 120]]} />
      </Sway>
    )
  }
  const stems = stage === 2 ? YOUNG_STEMS : FULL_STEMS
  const foliage = drawFoliage(stage, mood)
  const beads = stems.map((stem, index): Bead => {
    const { at } = stemSpine(stem, 'fresh')[16]!
    const off = index % 2 ? 9 : -10
    return stage === 2 ? [at[0] - 3, at[1] - 8, 2.2] : [at[0] + off * stem.size, at[1] + 4 - (index % 3) * 4, 2.4]
  })
  const flecks = stems.flatMap((stem) => {
    const spine = stemSpine(stem, 'dormant')
    const { at, heading } = spine[16]!
    return [
      [at[0] + sin(heading) * 7 - 2, at[1] - cos(heading) * 7 - 2] as const,
      [at[0] + sin(heading) * 13, at[1] - cos(heading) * 13 - 1] as const,
    ]
  })
  return (
    <>
      <Shapes of={foliage.back} />
      {([0, 1, 2] as const).map((layer) => (
        <Sway key={layer} from={SOIL.wildflower} layer={layer}>
          {stems
            .filter((stem) => stem.layer === layer)
            .map((stem) => (
              <Shapes key={stem.heading} of={drawStem(stem, mood, stage === 2)} />
            ))}
        </Sway>
      ))}
      <Shapes of={foliage.front} />
      <Dew beads={beads} />
      <Dust at={flecks} />
    </>
  )
})
