import { memo } from 'react'
import type { PlantMood } from '../../lib/types.ts'
import { GROW_POT } from './containers/vegetables.tsx'
import { closedPath, cos, cutEllipse, growSpine, leafPath, mix, ribbonPath, sin } from './geometry.ts'
import type { Point, SpinePoint } from './geometry.ts'
import { Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, PlantArtProps, Shape } from './parts.tsx'
import { backToFront, petalPath, placePetal } from './petals.ts'
import type { Bloom, PetalProfile } from './petals.ts'
import './Sunflower.css'

const [soilX, soilY] = GROW_POT.soil

interface Leaf {
  /** Where it joins the stem, as a step along its spine. */
  step: number
  heading: number
  length: number
  width: number
}

interface Stalk {
  length: number
  thick: number
  leaves: Leaf[]
}

const FULL_STALK: Stalk = {
  length: 120,
  thick: 7.4,
  leaves: [
    { step: 5, heading: -64, length: 66, width: 42 },
    { step: 4, heading: 72, length: 58, width: 37 },
    { step: 2, heading: -84, length: 44, width: 27 },
    { step: 1, heading: 86, length: 42, width: 26 },
  ],
}
const YOUNG_STALK: Stalk = {
  length: 74,
  thick: 6.4,
  leaves: [
    { step: 9, heading: -52, length: 32, width: 19 },
    { step: 6, heading: 72, length: 50, width: 32 },
    { step: 4, heading: -70, length: 54, width: 34 },
  ],
}

/** The stem hardly bends until it is time to sleep; then the heavy head sinks to one side. */
const POSTURE: Record<PlantMood, { reach: number; nod: number; droop: number }> = {
  fresh: { reach: 1.03, nod: 4, droop: 22 },
  settled: { reach: 0.98, nod: 12, droop: 40 },
  dormant: { reach: 1, nod: 142, droop: 70 },
}

const STEPS = 14

function stalkSpine({ length }: Stalk, mood: PlantMood): SpinePoint[] {
  const { reach, nod } = POSTURE[mood]
  return growSpine([soilX, soilY], -5, length * reach, (t) => -4 * t - nod * t ** 6, STEPS)
}

/** Half-widths from the leaf stalk, over the two round lobes, to the point. */
const LEAF_OUTLINE = [0.08, 0.1, 0.84, 1, 0.94, 0.78, 0.54, 0.26, 0.02]

function drawLeaf(at: Point, { heading, length, width }: Leaf, mood: PlantMood): Shape[] {
  const side = heading < 0 ? -1 : 1
  const { droop } = POSTURE[mood]
  const rib = growSpine(
    at,
    heading - side * 12,
    length,
    (t) => side * droop * t ** 1.4,
    LEAF_OUTLINE.length - 1,
  )
  const half = (index: number) => LEAF_OUTLINE[index]! * width * 0.5
  const edge = (index: number, reach: number): Point => {
    const { at: [x, y], heading: along } = rib[index]!
    return [x + cos(along) * half(index) * reach, y + sin(along) * half(index) * reach]
  }
  // The upper half catches the light.
  const upper = [2, 3, 4, 5, 6, 7].map((index) => edge(index, -side * 0.86))
  const veins = [2, 3, 4, 5].flatMap((index) =>
    [-1, 1].map((edgeSide) => leafPath(rib[index]!.at, edge(index + 1, edgeSide * 0.72), 1.5)),
  )
  return [
    {
      d: ribbonPath(rib, (t) => half(Math.round(t * (rib.length - 1))) * 2),
      fill: 'var(--leaf)',
      ink: true,
    },
    {
      d: closedPath([...rib.slice(1, 8).map((point) => point.at), ...upper.reverse()]),
      fill: 'var(--leaf-light)',
    },
    { d: ribbonPath(rib.slice(0, 8), (t) => mix(2.6, 0.8, t)) + veins.join(''), fill: 'var(--leaf-deep)' },
  ]
}

const PETAL: PetalProfile = [
  [0, 0.5],
  [0.48, 1],
  [1.01, 0.15],
]
const SEPAL: PetalProfile = [
  [0, 0.8],
  [0.36, 1],
  [1, 0.05],
]

interface Head extends Bloom {
  size: number
  petals: number
  /** 1 faces us with every petal spread, 0 is folded shut. */
  open: number
}

/** Radius of the brown heart. */
const HEART = 17

function petalsOf(head: Head, turn: number, length: number, width: number, lift: number) {
  const { size, open, petals } = head
  return backToFront(
    Array.from({ length: petals }, (_, index) => ({
      azimuth: turn + (index * 360) / petals,
      index,
    })),
  ).map(({ azimuth, index }) => ({
    d: petalPath(
      placePetal(head, {
        azimuth,
        elevation: mix(48, lift, open) + (index % 3) * 3,
        curl: mix(64, 10, open),
        length: length * size * (1 - ((index * 5) % 4) * 0.035),
        inset: (HEART - 3) * size * mix(0.62, 1, open),
      }),
      PETAL,
      width * size,
    ),
    sunny: cos(azimuth - 130) > -0.15,
    onTop: index % 2 === 0,
  }))
}

/** Two rings of petals in three flat tones, so that neighbours never melt together. */
function drawPetals(head: Head): Shape[] {
  const back = petalsOf(head, 12, 32, 7, 6)
  const front = petalsOf(head, 0, 29.5, 7.2, 14)
  const join = (list: typeof front) => list.map(({ d }) => d).join('')
  return [
    { d: join(back), fill: 'var(--petal-deep)', ink: true },
    { d: join(front.filter(({ onTop }) => !onTop)), fill: 'var(--petal)', ink: true },
    { d: join(front.filter(({ onTop }) => onTop)), fill: 'var(--petal)', ink: true },
    { d: join(front.filter(({ onTop, sunny }) => onTop && sunny)), fill: 'var(--petal-light)' },
  ]
}

function drawHeart(head: Head): Shape[] {
  const show = head.open < 0.2 ? 0.01 : 1
  const { place } = placePetal(head, { azimuth: 90, elevation: 90, curl: 0, length: 1 })
  const [x, y] = place(5 * head.size * show, 0)
  const r = HEART * head.size * show
  const flat = Math.abs(sin(head.tilt))
  const count = Math.round(1.3 * head.petals)
  const grain = 1.4 * show * Math.sqrt(head.size)
  const seeds = Array.from({ length: count }, (_, index) => {
    const out = r * (0.3 + 0.58 * Math.sqrt((index + 0.5) / count))
    const [sx, sy] = [x + cos(index * 137.5) * out, y + sin(index * 137.5) * out * flat]
    return leafPath([sx - grain, sy], [sx + grain, sy], grain * 1.9)
  })
  return [
    { d: cutEllipse(x, y, r, r * flat, 21, 0.03), fill: 'var(--heart)' },
    { d: cutEllipse(x - r * 0.1, y - r * 0.12, r * 0.78, r * 0.74 * flat, 22, 0.05), fill: 'var(--heart-light)' },
    { d: cutEllipse(x, y, r * 0.42, r * 0.4 * flat, 23, 0.06), fill: 'var(--heart-deep)' },
    { d: seeds.join(''), fill: 'var(--seed)' },
  ]
}

/** The green cup: hidden behind an open head, wrapped around a bud or a sleeping one. */
function drawCup(head: Head): Shape[] {
  const { size, open } = head
  const show = open > 0.5 ? 0.02 : 1
  const sepals = backToFront(
    Array.from({ length: 9 }, (_, index) => ({ azimuth: 270 + index * 40 })),
  ).filter(({ azimuth }) => sin(azimuth) < 0.3)
  return sepals.map(({ azimuth }, index) => ({
    d: petalPath(
      placePetal(head, {
        azimuth,
        elevation: 34,
        curl: 66,
        length: 19 * size * show,
        inset: 5 * size * show,
      }),
      SEPAL,
      8 * size * show,
    ),
    fill: index % 2 ? 'var(--leaf)' : 'var(--leaf-light)',
  }))
}

const OPEN: Record<PlantMood, number> = { fresh: 1.08, settled: 0.92, dormant: 0 }

function headOn(tip: SpinePoint, size: number, petals: number, mood: PlantMood, lean = 0): Head {
  const open = OPEN[mood]
  return {
    center: tip.at,
    size: size * (mood === 'dormant' ? 1.06 : 1),
    petals,
    open,
    roll: mood === 'dormant' ? tip.heading : lean,
    // More than 90 looks up into the flower, so that it nods.
    tilt: { fresh: 104, settled: 112, dormant: 12 }[mood],
  }
}

const drawHead = (head: Head) => [...drawPetals(head), ...drawCup(head), ...drawHeart(head)]

/** A round green bud with the first ochre showing. */
function drawBud(tip: SpinePoint, size: number, mood: PlantMood): Shape[] {
  const peek = { fresh: 1.14, settled: 1, dormant: 0.86 }[mood]
  const bud: Bloom = { center: tip.at, tilt: 26, roll: tip.heading }
  const wrap = (
    azimuths: number[],
    elevation: number,
    length: number,
    width: number,
    profile: PetalProfile,
  ) =>
    azimuths.map((azimuth) =>
      petalPath(
        placePetal(bud, { azimuth, elevation, curl: 72, length: length * size, inset: 5 * size }),
        profile,
        width * size,
      ),
    )
  const petals = wrap([90, 45, 135, 0, 180, 315, 225, 270], 34, 33 * peek, 9.4, PETAL)
  const back = wrap([345, 195, 305, 235, 270], 18, 25, 8, SEPAL)
  const front = wrap([325, 215, 288, 252], 24, 18, 7.6, SEPAL)
  const [x, y] = tip.at
  const core = 9 * size
  return [
    {
      d: cutEllipse(x + sin(tip.heading) * core, y - cos(tip.heading) * core, 13 * size, core, 24),
      fill: 'var(--petal-deep)',
    },
    { d: petals.join(''), fill: 'var(--petal)', ink: true },
    { d: petals.filter((_, index) => index % 2).join(''), fill: 'var(--petal-light)' },
    { d: back.join(''), fill: 'var(--leaf-deep)', ink: true },
    { d: front.join(''), fill: 'var(--leaf)', ink: true },
    { d: front.filter((_, index) => index % 2 === 0).join(''), fill: 'var(--leaf-light)' },
  ]
}

function drawStem(steps: readonly SpinePoint[], thick: number): Shape[] {
  const spine = steps.filter((_, index) => index % 2 === 0)
  const lit = spine.map((point) => ({ ...point, at: [point.at[0] - thick * 0.16, point.at[1]] as const }))
  return [
    { d: ribbonPath(spine, (t) => mix(thick, thick * 0.72, t)), fill: 'var(--leaf-deep)', ink: true },
    { d: ribbonPath(lit, (t) => mix(thick * 0.5, thick * 0.3, t)), fill: 'var(--leaf-light)' },
  ]
}

function sideSpine(from: Point, mood: PlantMood): SpinePoint[] {
  const { nod } = POSTURE[mood]
  return growSpine(from, 76, 74, (t) => -58 * t + nod * 0.95 * t ** 5, 10)
}

function drawSprout(mood: PlantMood): { shapes: Shape[]; top: Point } {
  const spread = { fresh: 62, settled: 74, dormant: 100 }[mood]
  const height = { fresh: 42, settled: 38, dormant: 34 }[mood]
  const spine = growSpine([soilX, soilY], -3, height, (t) => 6 * t, 8)
  const [middle, top] = [spine[4]!.at, spine[8]!.at]
  const seedLeaf = (side: 1 | -1): Shape[] => {
    const heading = side * (spread + 8)
    const tip: Point = [middle[0] + sin(heading) * 24, middle[1] - cos(heading) * 24]
    return [
      { d: leafPath(middle, tip, 15, -side * 3), fill: 'var(--leaf)', ink: true },
      { d: leafPath(middle, tip, 6.5, -side * 5), fill: 'var(--leaf-light)' },
    ]
  }
  const young = { step: 0, length: 27, width: 18 }
  return {
    top,
    shapes: [
      ...drawStem(spine, 5.4),
      ...seedLeaf(-1),
      ...seedLeaf(1),
      ...drawLeaf(top, { ...young, heading: -spread * 0.62 }, mood),
      ...drawLeaf(top, { ...young, heading: spread * 0.62 }, mood),
    ],
  }
}

function drawSeed(mood: PlantMood): Shape[] {
  const sink = { fresh: 0, settled: 1, dormant: 2.5 }[mood]
  const base: Point = [soilX - 6, soilY - 1 + sink]
  const tip: Point = [soilX + 8, soilY - 33 + sink]
  const stripe = (offset: number, width: number) =>
    leafPath([base[0] + offset * 0.4, base[1] - 3], [tip[0] - 1, tip[1] + 4], width, offset)
  return [
    { d: leafPath(base, tip, 22), fill: 'var(--husk)', ink: true },
    { d: stripe(-6, 4) + stripe(-0.4, 3.6) + stripe(5.2, 3), fill: 'var(--husk-light)' },
  ]
}

export const Sunflower = memo(function Sunflower({ stage, mood }: PlantArtProps) {
  if (stage === 0) {
    return (
      <SeedMound at={GROW_POT.soil}>
        <Shapes of={drawSeed(mood)} />
        <Dew beads={[[soilX + 1, soilY - 18, 2.6], [soilX - 11, soilY - 9, 2]]} />
      </SeedMound>
    )
  }
  if (stage === 1) {
    const { shapes, top: [x, y] } = drawSprout(mood)
    return (
      <Sway from={GROW_POT.soil}>
        <Shapes of={shapes} />
        <Dew beads={[[x - 13, y - 10, 2.3], [x + 15, y - 8, 2], [x - 17, y + 13, 2]]} />
        <Dust at={[[x - 10, y + 1], [x + 12, y + 3], [x + 1, y - 4]]} />
      </Sway>
    )
  }
  const stalk = stage === 3 ? FULL_STALK : YOUNG_STALK
  const spine = stalkSpine(stalk, mood)
  const tip = spine[STEPS]!
  const joint = spine[6]!.at
  const side = sideSpine(joint, mood)
  const main = headOn(tip, 1.1, 15, mood, -6)
  const [x, y] = tip.at
  const beads: Bead[] =
    stage === 3
      ? [[x - 25, y - 21, 2.8], [x + 29, y + 12, 2.6], [x - 8, y + 33, 2.4], [soilX - 34, soilY - 56, 2.6]]
      : [[x - 7, y - 9, 2.4], [soilX - 30, soilY - 44, 2.4], [soilX + 34, soilY - 43, 2.4]]
  return (
    <Sway from={GROW_POT.soil} stiff={stage === 3}>
      {stage === 3 && (
        <Sway from={joint} layer={1}>
          <Shapes of={drawStem(side, 4.8)} />
          <Shapes of={drawHead(headOn(side[10]!, 0.52, 10, mood, 14))} />
        </Sway>
      )}
      <Shapes of={drawStem(spine, stalk.thick)} />
      {stalk.leaves.map((leaf) => (
        <Shapes key={leaf.step} of={drawLeaf(spine[leaf.step]!.at, leaf, mood)} />
      ))}
      <Sway from={tip.at} layer={2} stiff>
        <Shapes of={stage === 3 ? drawHead(main) : drawBud(tip, 1, mood)} />
      </Sway>
      <Dew beads={beads} />
      <Dust at={[[x - 6, y + 4], [x + 4, y + 9], [soilX - 34, soilY - 38], [soilX + 34, soilY - 34]]} />
    </Sway>
  )
})
