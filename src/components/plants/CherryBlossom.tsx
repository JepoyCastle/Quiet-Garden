import { memo } from 'react'
import type { PlantMood } from '../../lib/types.ts'
import { cos, leafPath, mix, ribbonPath, seededRandom, sin } from './geometry.ts'
import type { Point, SpinePoint } from './geometry.ts'
import { MOUND } from './containers/trees.tsx'
import { Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, PlantArtProps, Shape } from './parts.tsx'
import './CherryBlossom.css'

/** Blossoms open wide after water; asleep they close and the clouds settle on their branches. */
const POSTURE: Record<PlantMood, { puff: number; open: number; sink: number; nod: number }> = {
  fresh: { puff: 1.05, open: 1.1, sink: -1, nod: 0 },
  settled: { puff: 1, open: 1, sink: 0, nod: 0.12 },
  dormant: { puff: 0.89, open: 0.62, sink: 4, nod: 0.6 },
}

/** Cherry wood is all elbows, so every branch is placed by hand, from the thick end to the thin. */
interface Branch {
  through: readonly Point[]
  thick: number
  thin: number
}

interface Cloud {
  at: Point
  rx: number
  ry: number
  /** How many single flowers can be made out in it. */
  flowers: number
  /** Cream with rose flowers rather than the other way round. */
  pale?: boolean
}

interface Bough {
  layer: 0 | 1 | 2
  from: Point
  behindWood?: boolean
  clouds: Cloud[]
  /** Buds hang in pairs from these points. */
  buds: Point[]
}

interface Tree {
  trunk: Branch
  branches: Branch[]
  boughs: Bough[]
  /** Young leaves, by foot and heading. */
  leaves: (readonly [Point, number])[]
}

const FULL_TREE: Tree = {
  trunk: {
    through: [[100, 217], [104, 198], [98, 178], [90, 160], [95, 140], [106, 122], [105, 100], [112, 78], [110, 48]],
    thick: 14.5,
    thin: 3,
  },
  branches: [
    { through: [[128, 101], [146, 106], [164, 98]], thick: 4.4, thin: 2 },
    { through: [[93, 158], [78, 146], [64, 138], [54, 120], [40, 108], [36, 92]], thick: 7.6, thin: 2.6 },
    { through: [[98, 134], [86, 118], [82, 100], [68, 86], [66, 60]], thick: 6.6, thin: 2.4 },
    { through: [[106, 122], [122, 114], [130, 98], [148, 86], [152, 62]], thick: 7, thin: 2.4 },
    { through: [[100, 131], [116, 134], [126, 128], [138, 130]], thick: 4, thin: 1.8 },
  ],
  boughs: [
    {
      layer: 0,
      from: [104, 110],
      behindWood: true,
      clouds: [
        { at: [88, 38], rx: 30, ry: 17, flowers: 3, pale: true },
        { at: [134, 44], rx: 27, ry: 17, flowers: 3 },
      ],
      buds: [],
    },
    {
      layer: 1,
      from: [92, 150],
      clouds: [
        { at: [36, 91], rx: 24, ry: 15, flowers: 4, pale: true },
        { at: [61, 61], rx: 29, ry: 17, flowers: 5 },
        { at: [82, 96], rx: 16, ry: 11, flowers: 2 },
      ],
      buds: [[54, 105], [30, 106], [78, 107]],
    },
    {
      layer: 2,
      from: [106, 124],
      clouds: [
        { at: [112, 30], rx: 25, ry: 15, flowers: 4 },
        { at: [155, 62], rx: 29, ry: 17, flowers: 5 },
        { at: [111, 71], rx: 21, ry: 13, flowers: 3, pale: true },
        { at: [168, 98], rx: 19, ry: 13, flowers: 3 },
        { at: [139, 129], rx: 13, ry: 8.5, flowers: 1, pale: true },
      ],
      buds: [[158, 110], [146, 79], [134, 138]],
    },
  ],
  leaves: [
    [[62, 136], -70],
    [[122, 112], 20],
    [[86, 119], -110],
    [[120, 133], 160],
  ],
}

const YOUNG_TREE: Tree = {
  trunk: {
    through: [[100, 217], [103, 202], [98, 186], [93, 170], [98, 154], [106, 140], [104, 122], [108, 104]],
    thick: 9.5,
    thin: 2.6,
  },
  branches: [
    { through: [[95, 172], [82, 160], [74, 146], [62, 138], [60, 126]], thick: 5, thin: 2.2 },
    { through: [[101, 148], [90, 132], [86, 114]], thick: 4, thin: 2 },
    { through: [[106, 140], [120, 132], [128, 118], [142, 110]], thick: 4.6, thin: 2 },
  ],
  boughs: [
    {
      layer: 1,
      from: [96, 160],
      clouds: [
        { at: [58, 124], rx: 15, ry: 10.5, flowers: 1 },
        { at: [85, 109], rx: 14, ry: 10, flowers: 1 },
      ],
      buds: [[50, 134], [66, 134], [82, 119]],
    },
    {
      layer: 2,
      from: [104, 140],
      clouds: [
        { at: [112, 95], rx: 17, ry: 12, flowers: 2 },
        { at: [145, 108], rx: 15, ry: 10.5, flowers: 1 },
      ],
      buds: [[118, 106], [138, 118], [152, 117]],
    },
  ],
  leaves: [
    [[74, 147], -78],
    [[88, 128], -66],
    [[121, 131], 84],
    [[105, 126], 48],
    [[80, 158], 206],
    [[129, 117], -20],
  ],
}

const at1 = (value: number) => Math.round(value * 10) / 10

/** Follows hand-placed points, so that a branch can be drawn along them. */
function spineThrough(points: readonly Point[]): SpinePoint[] {
  const last = points.length - 1
  return points.map((at, i) => {
    const [before, after] = [points[Math.max(0, i - 1)]!, points[Math.min(last, i + 1)]!]
    const heading = (Math.atan2(after[0] - before[0], before[1] - after[1]) * 180) / Math.PI
    return { at, heading, t: i / last }
  })
}

function drawBranch({ through, thick, thin }: Branch, flare = 0): Shape[] {
  const spine = spineThrough(through)
  const width = (t: number) => mix(thick, thin, t ** 0.8) + flare * (1 - t) ** 9
  const lit = spine.map((point) => {
    const [x, y] = point.at
    return { ...point, at: [x - width(point.t) * 0.25, y - 0.4] as const }
  })
  return [
    { d: ribbonPath(spine, width), fill: 'var(--bark)', ink: true },
    { d: ribbonPath(lit, (t) => width(t) * 0.34), fill: 'var(--bark-light)' },
  ]
}

/** The short bands across the bark that give a cherry away even in winter. */
function drawBands({ through, thick }: Branch): Shape {
  const bands = [1, 2, 3, 4].map((step) => {
    const [x, y] = through[step]!
    const half = thick * (0.32 - step * 0.035)
    return leafPath([x - half * 0.4, y + 3 - step], [x + half * 1.3, y + 1.6 - step], 1.7, 0.8)
  })
  return { d: bands.join(''), fill: 'var(--bark-deep)' }
}

/** A cloud with a scalloped edge, cut in one go around an ellipse. */
function scallops([x, y]: Point, rx: number, ry: number, lobes: number, seed: number): string {
  const random = seededRandom(seed)
  const corners = Array.from({ length: lobes }, (_, i): Point => {
    const angle = ((i + random() * 0.45) * 360) / lobes
    const reach = 0.86 + random() * 0.1
    return [x + sin(angle) * rx * reach, y - cos(angle) * ry * reach]
  })
  const arcs = corners.map((from, i) => {
    const to = corners[(i + 1) % lobes]!
    const radius = at1(Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.55)
    return `A${radius} ${radius} 0 0 1 ${at1(to[0])} ${at1(to[1])}`
  })
  return `M${at1(corners[0]![0])} ${at1(corners[0]![1])}${arcs.join('')}Z`
}

/** Five round petals. */
function flower([x, y]: Point, radius: number, turn: number): string {
  const corner = (i: number) =>
    `${at1(x + sin(turn + i * 72) * radius * 0.5)} ${at1(y - cos(turn + i * 72) * radius * 0.5)}`
  const petal = at1(radius * 0.35)
  return `M${corner(0)}${[1, 2, 3, 4, 5].map((i) => `A${petal} ${petal} 0 1 1 ${corner(i)}`).join('')}Z`
}

const dot = ([x, y]: Point, radius: number) => {
  const r = at1(radius)
  return `M${at1(x - r)} ${at1(y)}a${r} ${r} 0 1 1 ${at1(r * 2)} 0a${r} ${r} 0 1 1 ${at1(r * -2)} 0Z`
}

/** Edge, body and top of a cloud, and the flowers in it. */
const ROSE = ['var(--cloud-deep)', 'var(--cloud)', 'var(--cloud-light)', 'var(--petal)'] as const
const CREAM = ['var(--cloud)', 'var(--cloud-light)', 'var(--petal)', 'var(--bud-light)'] as const

function drawCloud({ at, rx, ry, flowers, pale }: Cloud, mood: PlantMood): Shape[] {
  const { puff, open, sink } = POSTURE[mood]
  const seed = Math.round(at[0] * 13 + at[1])
  const random = seededRandom(seed)
  const [x, y] = [at[0], at[1] + sink]
  const [w, h] = [rx * puff, ry * puff]
  const lobes = Math.round(5 + rx / 5)
  const blooms = Array.from({ length: flowers }, (_, i) => {
    const angle = seed * 40 + ((i + random() * 0.4) * 360) / flowers
    const reach = flowers === 1 ? 0.2 : 0.5 + random() * 0.3
    const spot: Point = [x + sin(angle) * w * reach, y - cos(angle) * h * reach]
    return { spot, radius: (6.4 + random() * 1.8) * open, turn: random() * 72 }
  })
  const [edge, body, top, bloom] = pale ? CREAM : ROSE
  const petals = blooms.map(({ spot, radius, turn }) => flower(spot, radius, turn)).join('')
  return [
    { d: scallops([x, y], w, h, lobes, seed) + petals, fill: edge, ink: true },
    { d: scallops([x - w * 0.07, y - h * 0.14], w * 0.84, h * 0.76, lobes - 1, seed + 1), fill: body },
    { d: scallops([x - w * 0.2, y - h * 0.3], w * 0.5, h * 0.42, 6, seed + 2), fill: top },
    { d: petals, fill: bloom },
    { d: blooms.map(({ spot, radius }) => dot(spot, radius * 0.24)).join(''), fill: 'var(--petal-heart)' },
  ]
}

/** Buds on thin stalks, two from each point, like the cherries that come later. */
function drawBuds(points: readonly Point[], mood: PlantMood): Shape[] {
  if (points.length === 0) return []
  const { sink, open } = POSTURE[mood]
  const pairs = points.flatMap(([x, y], i) =>
    [-1, 1].map((side) => {
      const foot: Point = [x, y + sink]
      const drop = 8 + ((i * 5 + side) % 3)
      return { foot, tip: [x + side * 4 + (i % 2), y + sink + drop] as const }
    }),
  )
  const bud = (size: number, shift: number) => {
    const [length, width] = [7.5 * mix(1, size, 0.6), 6.4 * size * mix(1, open, 0.4)]
    return pairs
      .map(({ tip: [x, y] }) => leafPath([x + shift, y - 1], [x + shift, y + length], width))
      .join('')
  }
  const stalks = pairs.map(({ foot, tip }) => leafPath(foot, tip, 2.2, 1)).join('')
  return [
    { d: stalks, fill: 'var(--leaf-deep)', ink: true },
    { d: bud(1, 0), fill: 'var(--bud)', ink: true },
    { d: bud(0.5, -0.8), fill: 'var(--bud-light)' },
  ]
}

function drawLeaves(leaves: Tree['leaves'], length: number, mood: PlantMood): Shape[] {
  const { nod } = POSTURE[mood]
  const paint = (slim: number) =>
    leaves
      .map(([foot, heading], i) => {
        const turned = mix(heading, heading < 0 ? -165 : 165, nod)
        const reach = length * (0.92 + (i % 3) * 0.08)
        const tip: Point = [foot[0] + sin(turned) * reach, foot[1] - cos(turned) * reach]
        const bend = (turned < 0 ? 1 : -1) * reach
        return leafPath(foot, tip, length * 0.5 * slim, bend * (slim === 1 ? 0.08 : 0.16))
      })
      .join('')
  return [
    { d: paint(1), fill: 'var(--leaf)', ink: true },
    { d: paint(0.45), fill: 'var(--leaf-light)' },
  ]
}

const WHIP: Branch = {
  through: [[100, 216], [102, 202], [97, 188], [94, 172], [99, 156], [105, 142], [103, 128]],
  thick: 5.6,
  thin: 2.6,
}
const WHIP_TWIG: Branch = { through: [[95, 174], [84, 164], [80, 154]], thick: 3.4, thin: 2 }
const WHIP_LEAVES: Tree['leaves'] = [
  [[99, 187], 66],
  [[80, 155], -48],
  [[82, 162], -112],
  [[98, 158], 58],
  [[104, 144], -62],
  [[103, 129], 28],
  [[103, 130], -34],
]

const CUTTING: Branch = {
  through: [[96, 214], [99, 204], [96, 194], [101, 184], [100, 176]],
  thick: 7,
  thin: 5,
}

/** A twig cut on the slant and pushed into the earth, already with a bud and a leaf. */
function drawCutting(mood: PlantMood): Shape[] {
  const { sink } = POSTURE[mood]
  return [
    ...drawLeaves([[[100, 188], 52]], 15, mood),
    ...drawBranch(CUTTING),
    { d: leafPath([97.6, 177], [102.8, 174.8], 3.4), fill: 'var(--petal)' },
    { d: leafPath([95, 195], [87, 184 + sink], 8, 1), fill: 'var(--bud)', ink: true },
    { d: leafPath([94, 193], [87.4, 184.6 + sink], 3.4, 1.4), fill: 'var(--bud-light)' },
  ]
}

/** The first few petals that have let go. */
function drawFallen(): Shape {
  const petals = [
    [73, 213, 20],
    [82, 219, -35],
    [126, 212, 60],
    [132, 218, -10],
    [116, 220, 30],
  ] as const
  return {
    d: petals
      .map(([x, y, turn]) => leafPath([x, y], [x + cos(turn) * 5.4, y + sin(turn) * 2.6], 4.6))
      .join(''),
    fill: 'var(--cloud-light)',
  }
}

export const CherryBlossom = memo(function CherryBlossom({ stage, mood }: PlantArtProps) {
  if (stage === 0) {
    return (
      <SeedMound at={MOUND.soil}>
        <Shapes of={drawCutting(mood)} />
        <Dew beads={[[108, 180, 2.2], [90, 186, 1.8]]} />
      </SeedMound>
    )
  }
  if (stage === 1) {
    return (
      <Sway from={MOUND.soil}>
        <Shapes of={drawLeaves(WHIP_LEAVES, 21, mood)} />
        <Shapes of={[...drawBranch(WHIP_TWIG), ...drawBranch(WHIP)]} />
        <Dew beads={[[111, 180, 2.2], [72, 148, 2], [96, 120, 1.9]]} />
        <Dust at={[[106, 188], [76, 163], [109, 136]]} />
      </Sway>
    )
  }
  const tree = stage === 2 ? YOUNG_TREE : FULL_TREE
  const drawBough = ({ layer, from, clouds, buds }: Bough) => (
    <Sway key={layer} from={from} layer={layer}>
      <Shapes of={drawBuds(buds, mood)} />
      <Shapes of={clouds.flatMap((cloud) => drawCloud(cloud, mood))} />
      <Dew beads={clouds.map(({ at, rx }, i): Bead => [at[0] + rx * 0.45, at[1] - 3 + i, 2.2])} />
      <Dust at={clouds.map(({ at, ry }): Point => [at[0] + 5, at[1] - ry * 0.5])} />
    </Sway>
  )
  return (
    <>
      {stage === 3 && <Shapes of={[drawFallen()]} />}
      <Sway from={MOUND.soil} stiff>
        {tree.boughs.filter(({ behindWood }) => behindWood).map(drawBough)}
        <Shapes of={drawLeaves(tree.leaves, stage === 2 ? 15 : 13, mood)} />
        <Shapes of={tree.branches.flatMap((branch) => drawBranch(branch))} />
        <Shapes of={[...drawBranch(tree.trunk, tree.trunk.thick * 0.9), drawBands(tree.trunk)]} />
        {tree.boughs.filter(({ behindWood }) => !behindWood).map(drawBough)}
      </Sway>
    </>
  )
})
