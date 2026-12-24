import { memo } from 'react'
import type { PlantMood } from '../../lib/types.ts'
import { NET_CUP_JAR } from './containers/vegetables.tsx'
import { bentPlace, blob, curvePath, sunnySide } from './cutouts.ts'
import { closedPath, cos, growSpine, leafPath, mix, ribbonPath, sin } from './geometry.ts'
import type { Point, SpinePoint } from './geometry.ts'
import { Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, PlantArtProps, Shape } from './parts.tsx'
import './Chili.css'

const SOIL = NET_CUP_JAR.soil
const [soilX, soilY] = SOIL

/** How far the leaves stand off their branch, and how full they are. */
const POSTURE: Record<PlantMood, { spread: number; droop: number; nod: number; plump: number }> = {
  fresh: { spread: 48, droop: 0, nod: 0, plump: 1.1 },
  settled: { spread: 60, droop: 10, nod: 4, plump: 1 },
  dormant: { spread: 100, droop: 34, nod: 64, plump: 0.76 },
}

interface Branch {
  /** Where it leaves the main stem, above the soil. */
  up: number
  heading: number
  length: number
  leaf: number
  layer: 0 | 1 | 2
}

type Color = 'red' | 'ochre' | 'green'

interface Pepper {
  at: Point
  heading: number
  length: number
  bend: number
  color: Color
}

interface Bush {
  branches: readonly Branch[]
  /** Offsets from the middle of the soil. Standing ones first, hanging ones in front. */
  peppers: readonly Pepper[]
  flowers: readonly Point[]
}

const YOUNG_BUSH: Bush = {
  branches: [
    { up: 22, heading: 12, length: 52, leaf: 24, layer: 0 },
    { up: 16, heading: -46, length: 40, leaf: 23, layer: 1 },
    { up: 18, heading: 58, length: 38, leaf: 22, layer: 1 },
    { up: 24, heading: -16, length: 40, leaf: 23, layer: 2 },
  ],
  peppers: [
    { at: [27, -58], heading: 34, length: 20, bend: 14, color: 'green' },
    { at: [-27, -38], heading: 192, length: 22, bend: -18, color: 'green' },
    { at: [21, -40], heading: 172, length: 23, bend: 18, color: 'green' },
    { at: [-3, -44], heading: 182, length: 20, bend: -16, color: 'green' },
  ],
  flowers: [[-15, -66], [37, -40]],
}

const FULL_BUSH: Bush = {
  branches: [
    { up: 30, heading: 26, length: 68, leaf: 29, layer: 0 },
    { up: 30, heading: -26, length: 68, leaf: 29, layer: 0 },
    { up: 26, heading: 2, length: 74, leaf: 29, layer: 0 },
    { up: 18, heading: -62, length: 54, leaf: 27, layer: 1 },
    { up: 18, heading: 64, length: 54, leaf: 27, layer: 1 },
    { up: 26, heading: -20, length: 42, leaf: 27, layer: 2 },
    { up: 24, heading: 32, length: 40, leaf: 26, layer: 2 },
  ],
  peppers: [
    { at: [9, -92], heading: 10, length: 28, bend: 12, color: 'red' },
    { at: [-15, -84], heading: -20, length: 27, bend: -12, color: 'ochre' },
    { at: [32, -78], heading: 30, length: 26, bend: -14, color: 'ochre' },
    { at: [-37, -66], heading: -42, length: 25, bend: 14, color: 'red' },
    { at: [-42, -38], heading: 192, length: 28, bend: -18, color: 'ochre' },
    { at: [43, -44], heading: 170, length: 29, bend: 18, color: 'red' },
    { at: [-21, -44], heading: 186, length: 29, bend: -20, color: 'red' },
    { at: [21, -42], heading: 174, length: 27, bend: 20, color: 'ochre' },
    { at: [1, -56], heading: 178, length: 29, bend: 18, color: 'red' },
  ],
  flowers: [],
}

function branchSpine(branch: Branch, mood: PlantMood): SpinePoint[] {
  const side = branch.heading < 0 ? -1 : 1
  return growSpine(
    [soilX + side * 1.5, soilY - branch.up],
    branch.heading,
    branch.length,
    (t) => -branch.heading * 0.34 * t + side * POSTURE[mood].nod * t ** 4,
    8,
  )
}

/** A leaf is a plain narrow blade; the sunny half is painted a tone lighter. */
function blade(at: Point, heading: number, length: number, width: number) {
  const tip: Point = [at[0] + sin(heading) * length, at[1] - cos(heading) * length]
  return {
    base: leafPath(at, tip, width),
    sun: leafPath(at, tip, width * 0.42, sunnySide(heading) * width * 0.17),
  }
}

/** A twig with leaves in pairs. All its leaves share one contour. */
function drawBranch(branch: Branch, mood: PlantMood): Shape[] {
  const { spread, droop, plump } = POSTURE[mood]
  const spine = branchSpine(branch, mood)
  const tip = spine[8]!
  const sag = (heading: number) => heading + Math.sign(heading || 1) * droop * Math.abs(sin(heading))
  const leaves = [
    ...[2, 5, 7].flatMap((step, index) =>
      [-1, 1].map((edge) => {
        const { at, heading } = spine[step]!
        const size = branch.leaf * (1 - index * 0.12)
        return blade(at, sag(heading + edge * (spread - index * 6)), size, size * 0.46 * plump)
      }),
    ),
    blade(tip.at, sag(tip.heading), branch.leaf * 0.86, branch.leaf * 0.38 * plump),
  ]
  const far = branch.layer === 0
  const twig = ribbonPath(spine.filter((_, index) => index % 4 === 0), (t) => mix(3.4, 1.6, t))
  return [
    { d: twig, fill: 'var(--stem)', ink: true },
    {
      d: leaves.map(({ base }) => base).join(''),
      fill: far ? 'var(--leaf-deep)' : 'var(--leaf)',
      ink: true,
    },
    { d: leaves.map(({ sun }) => sun).join(''), fill: far ? 'var(--leaf)' : 'var(--leaf-light)' },
    { d: twig, fill: 'var(--stem)' },
  ]
}

/** Half the width of a pepper from cap to tip, as a part of its length. */
const PEPPER = [
  [0, 0.12],
  [0.22, 0.155],
  [0.5, 0.13],
  [0.78, 0.07],
  [1, 0.012],
] as const

/** Slim, a little curved, with a green cap. */
function drawPepper({ at: [dx, dy], heading, length, bend, color }: Pepper, seed: number): Shape[] {
  const [x, y] = [soilX + dx, soilY + dy]
  const place = bentPlace([x, y], heading, length, bend * 1.6)
  const side = (hand: 1 | -1) => PEPPER.map(([along, half]) => place(along, half * length * hand))
  const sunny = sunnySide(heading)
  const stalk: Point = [x - sin(heading) * length * 0.32, y + cos(heading) * length * 0.32]
  return [
    { d: closedPath([...side(1), ...side(-1).reverse()]), fill: `var(--${color})`, ink: true },
    {
      d: curvePath([
        place(0.14, sunny * length * 0.07),
        place(0.4, sunny * length * 0.15),
        place(0.84, sunny * length * 0.02),
        place(0.44, sunny * length * 0.02),
      ]),
      fill: `var(--${color}-light)`,
    },
    {
      d: blob(x, y, length * 0.165, length * 0.13, seed) + leafPath([x, y], stalk, 3, length * 0.03),
      fill: 'var(--calyx)',
      ink: true,
    },
  ]
}

/** A small cream star that looks down. */
function drawFlower([dx, dy]: Point, mood: PlantMood): Shape[] {
  const open = { fresh: 1.1, settled: 1, dormant: 0.76 }[mood]
  const [x, y] = [soilX + dx, soilY + dy]
  return [
    {
      d: [10, 82, 154, 226, 298]
        .map((turn) =>
          leafPath([x, y], [x + sin(turn) * 9 * open, y - cos(turn) * 8 * open], 7 * open),
        )
        .join(''),
      fill: 'var(--flower)',
      ink: true,
    },
    { d: blob(x, y + 0.3, 2.6, 2.4, 431, 0.1), fill: 'var(--flower-heart)' },
  ]
}

function drawTrunk(height: number, width: number): Shape[] {
  const spine = growSpine([soilX, soilY + 1], 0, height, () => 0, 2)
  return [
    { d: ribbonPath(spine, (t) => mix(width, width * 0.7, t)), fill: 'var(--stem)', ink: true },
    {
      d: ribbonPath(
        spine.map((point) => ({ ...point, at: [point.at[0] - width * 0.16, point.at[1]] as const })),
        () => width * 0.26,
      ),
      fill: 'var(--leaf-light)',
    },
  ]
}

function sproutSpine(mood: PlantMood) {
  const [height, bow] = ({ fresh: [33, -4], settled: [30, -2], dormant: [28, 24] } as const)[mood]
  return growSpine([soilX, soilY], 1, height, (t) => bow * t ** 1.5, 10)
}

/** Four neat, glossy little blades on a short stem. */
function drawSprout(mood: PlantMood): Shape[] {
  const spine = sproutSpine(mood)
  const { spread, plump } = POSTURE[mood]
  const pair = (step: number, open: number, length: number) =>
    [-1, 1].flatMap((side): Shape[] => {
      const { at, heading } = spine[step]!
      const leaf = blade(at, heading + side * open, length, length * 0.42 * plump)
      return [
        { d: leaf.base, fill: 'var(--leaf)', ink: true },
        { d: leaf.sun, fill: 'var(--leaf-light)' },
      ]
    })
  return [
    ...pair(6, spread + 22, 21),
    { d: ribbonPath(spine, (t) => mix(4.2, 2.8, t)), fill: 'var(--stem)', ink: true },
    ...pair(10, spread * 0.62, 24),
  ]
}

/** Three flat cream seeds, each with a dimple. */
function drawSeeds(mood: PlantMood): Shape[] {
  const sink = { fresh: 0, settled: 0.7, dormant: 2.4 }[mood]
  return (
    [
      [-9, -11.6, 6.6],
      [9.6, -11, 6.2],
      [0.6, -17.6, 7.2],
    ] as const
  ).flatMap(([dx, dy, r], index): Shape[] => {
    const [x, y] = [soilX + dx, soilY + dy + sink]
    return [
      { d: blob(x, y, r, r * 0.86, 441 + index, 0.1), fill: 'var(--seed)', ink: true },
      { d: blob(x - r * 0.16, y - r * 0.16, r * 0.62, r * 0.5, 444 + index, 0.1), fill: 'var(--seed-light)' },
      { d: blob(x + r * 0.3, y + r * 0.2, r * 0.22, r * 0.18, 447 + index), fill: 'var(--seed-deep)' },
    ]
  })
}

export const Chili = memo(function Chili({ stage, mood }: PlantArtProps) {
  if (stage === 0) {
    return (
      <SeedMound at={SOIL}>
        <Shapes of={drawSeeds(mood)} />
        <Dew beads={[[103.6, 163.4, 2.1], [89, 174, 1.8]]} />
      </SeedMound>
    )
  }
  if (stage === 1) {
    const { at: [x, y] } = sproutSpine('fresh')[10]!
    return (
      <Sway from={SOIL}>
        <Shapes of={drawSprout(mood)} />
        <Dew beads={[[x - 8, y - 12, 2], [x + 9, y - 10, 1.9], [x + 13, y + 9, 1.7]]} />
        <Dust at={[[95, 160], [107, 160], [101, 155]]} />
      </Sway>
    )
  }
  const bush = stage === 2 ? YOUNG_BUSH : FULL_BUSH
  const standing = bush.peppers.filter(({ heading }) => Math.abs(heading) < 90)
  const hanging = bush.peppers.filter(({ heading }) => Math.abs(heading) >= 90)
  const beads = bush.branches.map((branch, index): Bead => {
    const { at: [x, y], heading } = branchSpine(branch, 'fresh')[8]!
    return [x + sin(heading) * 10, y - cos(heading) * 10, 1.8 + (index % 3) * 0.3]
  })
  const layer = (wanted: Branch['layer']) =>
    bush.branches
      .filter((branch) => branch.layer === wanted)
      .map((branch) => <Shapes key={branch.heading} of={drawBranch(branch, mood)} />)
  return (
    <Sway from={SOIL} stiff>
      <Sway from={SOIL} layer={0} stiff>
        {layer(0)}
        {standing.map((pepper, index) => (
          <Shapes key={index} of={drawPepper(pepper, 451 + index)} />
        ))}
      </Sway>
      <Shapes of={drawTrunk(stage === 2 ? 26 : 34, stage === 2 ? 5.4 : 6.8)} />
      <Sway from={SOIL} layer={1} stiff>
        {layer(1)}
        {layer(2)}
        {bush.flowers.map((at) => (
          <Shapes key={at[0]} of={drawFlower(at, mood)} />
        ))}
        {hanging.map((pepper, index) => (
          <Shapes key={index} of={drawPepper(pepper, 461 + index)} />
        ))}
      </Sway>
      <Dew beads={beads} />
      <Dust at={bush.branches.slice(0, 5).map((branch): Point => {
        const { at: [x, y] } = branchSpine(branch, 'dormant')[6]!
        return [x, y]
      })} />
    </Sway>
  )
})
