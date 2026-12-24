import { memo } from 'react'
import type { PlantMood } from '../../lib/types.ts'
import { NET_CUP_JAR } from './containers/vegetables.tsx'
import {
  bentPlace,
  blob,
  curvePath,
  leafOutline,
  leafSun,
  stalkPath,
  sunnySide,
} from './cutouts.ts'
import type { LeafEdge } from './cutouts.ts'
import { cos, growSpine, leafPath, mix, ribbonPath, sin } from './geometry.ts'
import type { Point, SpinePoint } from './geometry.ts'
import { Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, PlantArtProps, Shape } from './parts.tsx'
import './Tomato.css'

const SOIL = NET_CUP_JAR.soil
const [soilX, soilY] = SOIL

/** Leaves lift after water and hang from their stalks when asleep. */
const POSTURE: Record<PlantMood, { heading: number; droop: number; reach: number; plump: number }> = {
  fresh: { heading: -7, droop: 16, reach: 1.04, plump: 1.08 },
  settled: { heading: 3, droop: 34, reach: 1, plump: 1 },
  dormant: { heading: 26, droop: 58, reach: 0.95, plump: 0.76 },
}

/** Soft, uneven lobes down both sides. */
const LEAFLET: LeafEdge = [
  [0.02, 0.9],
  [0.26, 0.74],
  [0.42, 1.3],
  [0.56, 0.56],
  [0.74, 0.72],
]
const SEED: LeafEdge = [
  [0, 1.2],
  [0.42, 1],
  [0.8, 0.9],
]

/** A feathered leaf: a stalk with two pairs of leaflets and a larger one at the end. */
function drawLeaf(at: Point, heading: number, length: number, mood: PlantMood, far = false): Shape[] {
  const { heading: lower, droop, reach, plump } = POSTURE[mood]
  const side = heading < 0 ? -1 : 1
  const start = heading + side * lower
  const bend = side * droop
  const stalk = bentPlace(at, start, length * 0.66 * reach, bend)
  const leaflet = (along: number, turn: number, size: number, width: number) => {
    const direction = start + bend * along + turn
    const place = bentPlace(stalk(along, 0), direction, length * size, side * 8)
    return {
      blade: leafOutline(place, LEAFLET, length * width * plump),
      sun: leafSun(place, length * width * plump, sunnySide(direction)),
    }
  }
  const leaflets = [
    ...[-66, 66].map((turn) => leaflet(0.4, turn, 0.3, 0.125)),
    ...[-56, 56].map((turn) => leaflet(0.76, turn, 0.34, 0.14)),
    leaflet(1, 0, 0.44, 0.18),
  ]
  return [
    { d: stalkPath(stalk, 1.4, 0.8), fill: 'var(--stem)', ink: true },
    {
      d: leaflets.map(({ blade }) => blade).join(''),
      fill: far ? 'var(--leaf-deep)' : 'var(--leaf)',
      ink: true,
    },
    { d: leaflets.map(({ sun }) => sun).join(''), fill: far ? 'var(--leaf)' : 'var(--leaf-light)' },
    { d: stalkPath(stalk, 1.3, 0.7), fill: 'var(--stem)' },
  ]
}

type Fruit = readonly [dx: number, dy: number, radius: number]

interface Truss {
  /** How far up the stem it hangs, 0..1. */
  along: number
  side: 1 | -1
  /** Offsets from the stem, back to front. */
  fruit: readonly Fruit[]
}

interface Vine {
  height: number
  cane: number
  leaves: readonly (readonly [along: number, heading: number, length: number, far?: true])[]
  trusses: readonly Truss[]
  /** Yellow stars near the top, as offsets from the tip. */
  flowers: readonly Point[]
}

const YOUNG_VINE: Vine = {
  height: 100,
  cane: 124,
  leaves: [
    [0.3, 62, 50, true],
    [0.5, -52, 48, true],
    [0.14, -72, 46],
    [0.72, 50, 42],
    [0.86, -40, 38],
    [1, 8, 32],
  ],
  trusses: [
    { along: 0.6, side: -1, fruit: [[23, 8, 7], [13, 16, 7.6], [25, 21, 7]] },
    { along: 0.46, side: 1, fruit: [[24, 11, 6.6], [15, 19, 7.4]] },
  ],
  flowers: [[18, 5], [-14, 12]],
}

const FULL_VINE: Vine = {
  height: 145,
  cane: 166,
  leaves: [
    [0.22, 66, 58, true],
    [0.34, -62, 60, true],
    [0.55, 60, 58, true],
    [0.68, -56, 54, true],
    [0.08, -76, 52],
    [0.1, 82, 46],
    [0.82, 50, 48],
    [0.9, -42, 42],
    [1, 12, 32],
  ],
  trusses: [
    { along: 0.86, side: 1, fruit: [[25, 11, 8.4], [13, 17, 9], [25, 26, 8.6]] },
    { along: 0.66, side: -1, fruit: [[31, 9, 9], [17, 14, 9.8], [34, 26, 9.4], [21, 31, 10.2]] },
    { along: 0.42, side: 1, fruit: [[33, 9, 9.2], [18, 13, 10], [36, 26, 9.4], [22, 31, 10.4]] },
  ],
  flowers: [],
}

function stemSpine(vine: Vine): SpinePoint[] {
  return growSpine([soilX - 5, soilY + 1], 4, vine.height, (t) => 9 * sin(t * 520), 20)
}

const pointAt = (spine: readonly SpinePoint[], along: number) =>
  spine[Math.round(along * (spine.length - 1))]!

/** A round fruit under a green star. */
function drawFruit([x, y]: Point, radius: number, color: 'fruit' | 'green', seed: number): Shape[] {
  const spot = (heading: number, reach: number): Point => [
    x + sin(heading) * radius * reach,
    y - cos(heading) * radius * reach,
  ]
  const shade = curvePath([
    spot(44, 0.98),
    spot(118, 1.42),
    spot(204, 0.92),
    spot(126, 0.72),
  ])
  /** Five sepals draped over the top, with the dips between them close to the stalk. */
  const star = curvePath(
    ([
      [-98, 0.86],
      [-118, 0.1],
      [-146, 0.84],
      [-160, 0.12],
      [180, 0.78],
      [160, 0.12],
      [146, 0.84],
      [118, 0.1],
      [98, 0.86],
      [0, 0.3],
    ] as const).map(([heading, reach]): Point => [
      x + sin(heading) * radius * reach,
      y - radius * (0.8 + cos(heading) * reach * 0.62),
    ]),
  )
  return [
    { d: blob(x, y, radius * 1.07, radius * 0.97, seed), fill: `var(--${color})`, ink: true },
    { d: shade, fill: `var(--${color}-deep)` },
    {
      d: blob(x - radius * 0.4, y - radius * 0.06, radius * 0.34, radius * 0.4, seed + 1, 0.1),
      fill: `var(--${color}-light)`,
    },
    { d: star, fill: 'var(--calyx)' },
  ]
}

const fruitSpots = (truss: Truss, from: Point) =>
  truss.fruit.map(([dx, dy, r]) => ({ at: [from[0] + dx * truss.side, from[1] + dy] as const, r }))

function drawTruss(truss: Truss, from: Point, ripe: boolean, seed: number): Shape[] {
  const spots = fruitSpots(truss, from)
  const stalks = spots.map(({ at: [x, y], r }) => {
    const top: Point = [x, y - r * 0.8]
    const bend = -truss.side * 5
    return leafPath(from, top, 3.6, bend)
  })
  return [
    { d: stalks.join(''), fill: 'var(--stem-deep)', ink: true },
    ...spots.flatMap(({ at, r }, index) => drawFruit(at, r, ripe ? 'fruit' : 'green', seed + index * 3)),
  ]
}

function drawFlower([x, y]: Point, mood: PlantMood): Shape[] {
  const open = { fresh: 1.1, settled: 1, dormant: 0.8 }[mood]
  const petals: Shape = {
    d: [-150, -76, 0, 76, 150]
      .map((heading) =>
        leafPath([x, y], [x + sin(heading + 12) * 8.4 * open, y - cos(heading + 12) * 7.4 * open], 5.4 * open),
      )
      .join(''),
    fill: 'var(--flower)',
    ink: true,
  }
  return [petals, { d: blob(x, y + 0.4, 2.5, 2.5, 311, 0.08), fill: 'var(--flower-deep)' }]
}

/** The bamboo cane the vine is tied to. */
function drawCane(height: number): Shape[] {
  const x = soilX + 4
  const top = soilY - height
  const cane = growSpine([x, soilY - 3], -1.4, height - 5, () => 0, 2)
  const knots = [0.2, 0.42, 0.63, 0.83].map((t) => {
    const y = mix(soilY, top, t)
    return blob(x - height * t * 0.0244, y, 3.4, 1.3, 321)
  })
  return [
    { d: ribbonPath(cane, () => 5), fill: 'var(--cane)', ink: true },
    {
      d: ribbonPath(
        cane.map((point) => ({ ...point, at: [point.at[0] - 1.1, point.at[1]] as const })),
        () => 1.5,
      ),
      fill: 'var(--cane-light)',
    },
    { d: knots.join(''), fill: 'var(--cane-deep)' },
  ]
}

/** Raffia bows that hold the stem to the cane. */
function drawTies(spine: readonly SpinePoint[], at: readonly number[]): Shape {
  return {
    d: at
      .map((along) => {
        const { at: [x, y] } = pointAt(spine, along)
        const middle = (x + soilX + 2) / 2
        return (
          blob(middle, y, 6.2, 2.1, 331, 0.08) +
          leafPath([middle + 3, y], [middle + 10, y + 7], 2.4, -1) +
          leafPath([middle + 3, y], [middle + 4, y + 9], 2.2, 1)
        )
      })
      .join(''),
    fill: 'var(--tie)',
  }
}

function drawStem(points: readonly SpinePoint[], width: number): Shape[] {
  const spine = points.filter((_, index) => index % 5 === 0)
  return [
    { d: ribbonPath(spine, (t) => mix(width, width * 0.55, t)), fill: 'var(--stem-deep)', ink: true },
    {
      d: ribbonPath(
        spine.map((point) => ({ ...point, at: [point.at[0] - 0.7, point.at[1]] as const })),
        (t) => mix(width * 0.42, width * 0.24, t),
      ),
      fill: 'var(--leaf-light)',
    },
  ]
}

function sproutSpine(mood: PlantMood) {
  const [height, bow] = ({ fresh: [40, -6], settled: [36, -3], dormant: [33, 26] } as const)[mood]
  return growSpine([soilX, soilY], 2, height, (t) => bow * t ** 1.5, 10)
}

function drawSprout(mood: PlantMood): Shape[] {
  const spine = sproutSpine(mood)
  const [middle, top] = [spine[6]!, spine[10]!]
  const drop = { fresh: 66, settled: 80, dormant: 118 }[mood]
  /** The first two leaves are plain and narrow; the feathered ones come after. */
  const seedLeaves = [-1, 1].flatMap((side): Shape[] => {
    const tip: Point = [middle.at[0] + sin(side * drop) * 22, middle.at[1] - cos(side * drop) * 22]
    return [
      { d: leafPath(middle.at, tip, 8.4, -side * 2.4), fill: 'var(--leaf)', ink: true },
      { d: leafPath(middle.at, tip, 3.6, -side * 3.8), fill: 'var(--leaf-light)' },
    ]
  })
  return [
    ...seedLeaves,
    ...drawStem(spine, 4.4),
    ...drawLeaf(top.at, -44, 25, mood),
    ...drawLeaf(top.at, 36, 28, mood),
  ]
}

/** Three flat, papery seeds. */
function drawSeeds(mood: PlantMood): Shape[] {
  const sink = { fresh: 0, settled: 0.8, dormant: 2.4 }[mood]
  return (
    [
      [-9, -11, -28, 6.4],
      [9, -11.4, 26, 6.6],
      [0, -17.6, -6, 7.4],
    ] as const
  ).flatMap(([dx, dy, heading, size]): Shape[] => {
    const place = bentPlace([soilX + dx, soilY + dy + size + sink], heading, size * 2, 0)
    return [
      { d: leafOutline(place, SEED, size * 0.8), fill: 'var(--seed)', ink: true },
      { d: leafSun(place, size * 0.8, -1), fill: 'var(--seed-light)' },
    ]
  })
}

export const Tomato = memo(function Tomato({ stage, mood }: PlantArtProps) {
  if (stage === 0) {
    return (
      <SeedMound at={SOIL}>
        <Shapes of={drawSeeds(mood)} />
        <Dew beads={[[103, 163, 2.2], [89, 174, 1.8]]} />
      </SeedMound>
    )
  }
  if (stage === 1) {
    const { at: [x, y] } = sproutSpine('fresh')[10]!
    return (
      <Sway from={SOIL}>
        <Shapes of={drawSprout(mood)} />
        <Dew beads={[[x - 16, y - 12, 2.1], [x + 15, y - 14, 2.1], [x - 12, y + 9, 1.7]]} />
        <Dust at={[[93, 156], [107, 154], [100, 160]]} />
      </Sway>
    )
  }
  const vine = stage === 2 ? YOUNG_VINE : FULL_VINE
  const ripe = stage === 3
  const spine = stemSpine(vine)
  const tip = pointAt(spine, 1).at
  const leaves = (far: boolean) =>
    vine.leaves
      .filter((leaf) => Boolean(leaf[3]) === far)
      .flatMap(([along, heading, length]) =>
        drawLeaf(pointAt(spine, along).at, heading, length, mood, far),
      )
  const beads = vine.trusses.flatMap((truss) =>
    fruitSpots(truss, pointAt(spine, truss.along).at)
      .slice(-2)
      .map(({ at: [x, y], r }): Bead => [x + r * 0.34, y + r * 0.2, r * 0.24]),
  )
  return (
    <Sway from={SOIL} stiff>
      <Shapes of={leaves(true)} />
      <Shapes of={drawCane(vine.cane)} />
      <Shapes of={drawStem(spine, stage === 2 ? 5 : 6)} />
      <Shapes of={[drawTies(spine, stage === 2 ? [0.42] : [0.3, 0.74])]} />
      <Shapes of={leaves(false)} />
      {vine.flowers.map(([dx, dy], index) => (
        <Shapes key={index} of={drawFlower([tip[0] + dx, tip[1] + dy], mood)} />
      ))}
      {vine.trusses.map((truss, index) => {
        const from = pointAt(spine, truss.along).at
        return (
          <Sway key={truss.along} from={from} layer={index === 1 ? 2 : 1}>
            <Shapes of={drawTruss(truss, from, ripe, 341 + index * 20)} />
          </Sway>
        )
      })}
      <Dew beads={beads} />
      <Dust at={vine.leaves.slice(-3).map(([along], index): Point => {
        const { at: [x, y] } = pointAt(spine, along)
        return [x + (index - 1) * 11, y - 3 + index * 2]
      })} />
    </Sway>
  )
})
