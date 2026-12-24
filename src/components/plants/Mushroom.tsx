import { memo } from 'react'
import type { GrowthStage, PlantMood } from '../../lib/types.ts'
import { closedPath, cos, cutEllipse, growSpine, leafPath, mix, ribbonPath, sin } from './geometry.ts'
import type { Point } from './geometry.ts'
import { Dew, Dust, SeedMound, Shapes, Sway } from './parts.tsx'
import type { Bead, Shape } from './parts.tsx'
import { SOIL } from './Pots.tsx'

const [soilX, soilY] = SOIL.mushroom

interface Toadstool {
  foot: Point
  heading: number
  /** Length of the stem when fresh. */
  height: number
  /** Half the width of the cap when fresh. */
  cap: number
  /** Leaning back far enough to show the gills. */
  gills: boolean
}

/** Listed from the back of the log to the front. */
const FULL_CLUSTER: Toadstool[] = [
  { foot: [soilX - 17, soilY - 1], heading: -21, height: 66, cap: 29, gills: true },
  { foot: [soilX + 20, soilY - 1], heading: 21, height: 58, cap: 27, gills: true },
  { foot: [soilX + 2, soilY + 1], heading: -2, height: 86, cap: 43, gills: true },
  { foot: [soilX - 26, soilY + 3], heading: -30, height: 24, cap: 14, gills: false },
  { foot: [soilX + 12, soilY + 4], heading: 14, height: 29, cap: 16, gills: false },
  { foot: [soilX - 9, soilY + 5], heading: -9, height: 19, cap: 12, gills: false },
]

const YOUNG_CLUSTER: Toadstool[] = [
  { foot: [soilX + 15, soilY], heading: 19, height: 33, cap: 17, gills: false },
  { foot: [soilX - 4, soilY + 1], heading: -6, height: 52, cap: 27, gills: true },
  { foot: [soilX - 19, soilY + 3], heading: -24, height: 21, cap: 13, gills: false },
]

const PINS: Toadstool[] = [
  { foot: [soilX + 13, soilY], heading: 15, height: 24, cap: 11.5, gills: false },
  { foot: [soilX - 3, soilY + 1], heading: -5, height: 36, cap: 15, gills: false },
  { foot: [soilX - 18, soilY + 3], heading: -20, height: 17, cap: 10, gills: false },
]

interface Posture {
  stem: number
  cap: number
  dome: number
  /** Pulls the rim in under the cap until it closes like a button. */
  tuck: number
  lean: number
}

/** Shy when dry, showing off after rain. */
const POSTURE: Record<PlantMood, Posture> = {
  fresh: { stem: 1, cap: 1, dome: 0.8, tuck: 0, lean: 1 },
  settled: { stem: 0.52, cap: 0.76, dome: 0.92, tuck: 0.08, lean: 1 },
  dormant: { stem: 0.42, cap: 0.58, dome: 1.42, tuck: 0.34, lean: 1.5 },
}

/** Spots on the dome: across -1..1, up 0..1, size relative to the cap. */
const SPOTS = [
  [-0.5, 0.5, 0.15],
  [-0.06, 0.74, 0.17],
  [0.36, 0.42, 0.13],
  [-0.2, 0.24, 0.1],
  [0.66, 0.26, 0.08],
  [-0.72, 0.24, 0.07],
  [0.34, 0.82, 0.08],
] as const

function capFrame(toadstool: Toadstool, mood: PlantMood) {
  const posture = POSTURE[mood]
  const spine = growSpine(
    toadstool.foot,
    toadstool.heading * posture.lean,
    toadstool.height * posture.stem,
    (t) => -toadstool.heading * 0.7 * t ** 1.4,
    8,
  )
  const top = spine[spine.length - 1]!
  const width = toadstool.cap * posture.cap
  const height = width * posture.dome
  const roll = top.heading * (toadstool.gills ? 1.1 : 0.9)
  /** Cap coordinates: across from the stem, up from the rim. */
  const place = (across: number, up: number): Point => [
    top.at[0] + across * cos(roll) + up * sin(roll),
    top.at[1] + across * sin(roll) - up * cos(roll),
  ]
  return { spine, width, height, place, posture }
}

function onDome(across: number, up: number, width: number, height: number): Point {
  return [across * width * Math.sqrt(1 - (up * 0.92) ** 2), up * height]
}

function drawToadstool(toadstool: Toadstool, mood: PlantMood): Shape[] {
  const { spine, width: w, height: h, place, posture } = capFrame(toadstool, mood)
  const rim = w * (1 - posture.tuck)
  const under = mood === 'dormant' && toadstool.gills ? w * 0.07 : w * (toadstool.gills ? 0.2 : 0.3)
  const dome = closedPath([
    place(-rim, 0),
    place(-w * 0.96, h * 0.3),
    place(-w * 0.68, h * 0.76),
    place(-w * 0.1, h * 1.02),
    place(w * 0.56, h * 0.84),
    place(w * 0.95, h * 0.34),
    place(rim, 0),
    place(rim * 0.55, -under * 0.86),
    place(0, -under),
    place(-rim * 0.55, -under * 0.86),
  ])
  const sunny = closedPath([
    place(-rim * 0.96, h * 0.06),
    place(-w * 0.9, h * 0.34),
    place(-w * 0.64, h * 0.73),
    place(-w * 0.1, h * 0.97),
    place(w * 0.24, h * 0.9),
    place(-w * 0.18, h * 0.72),
    place(-w * 0.5, h * 0.4),
    place(-w * 0.72, -under * 0.1),
  ])
  const shaded = closedPath([
    place(w * 0.6, h * 0.8),
    place(w * 0.94, h * 0.34),
    place(rim * 0.99, 0),
    place(rim * 0.55, -under * 0.82),
    place(-rim * 0.1, -under * 0.96),
    place(rim * 0.36, -under * 0.3),
    place(w * 0.66, h * 0.24),
  ])
  const spots = SPOTS.slice(0, toadstool.cap > 20 ? 7 : 3)
    .map(([across, up, size], index) => {
      const [x, y] = place(...onDome(across, up, w, h))
      const r = size * w * (toadstool.cap > 20 ? 1 : 1.12)
      return cutEllipse(x, y, r * (1 - Math.abs(across) * 0.35), r * 0.76, 101 + index, 0.1)
    })
    .join('')
  const thickness = Math.max(3.6, toadstool.cap * 0.27) * mix(1, posture.cap, 0.5)
  const stemWidth = (t: number) => thickness * mix(1.25, 0.9, t)
  const stem: Shape[] = [
    { d: ribbonPath(spine, stemWidth), fill: 'var(--stalk)', ink: true },
    {
      d: ribbonPath(
        spine.map((point) => ({
          ...point,
          at: [point.at[0] + stemWidth(point.t) * 0.26, point.at[1]] as const,
        })),
        (t) => stemWidth(t) * 0.46,
      ),
      fill: 'var(--stalk-shade)',
    },
  ]
  const cap: Shape[] = [
    { d: dome, fill: 'var(--cap)', ink: true },
    { d: shaded, fill: 'var(--cap-deep)' },
    { d: sunny, fill: 'var(--cap-light)' },
    { d: spots, fill: 'var(--spot)' },
  ]
  if (!toadstool.gills) return [...stem, ...cap]

  const depth = under * 0.86
  const gillEdge = (angle: number, scale: number): Point =>
    place(cos(angle) * rim * 0.93 * scale, -under * 0.08 + sin(angle) * depth * scale)
  const oval = (scale: number) =>
    closedPath(Array.from({ length: 12 }, (_, index) => gillEdge(index * 30, scale)))
  const folds = Array.from({ length: 18 }, (_, index) =>
    leafPath(gillEdge(index * 20 + 6, 0.2), gillEdge(index * 20 + 6, 0.94), w * 0.034),
  ).join('')
  const ringAt = spine[5]!
  const skirt = closedPath([
    [ringAt.at[0] - thickness * 0.5, ringAt.at[1] - thickness * 0.75],
    [ringAt.at[0] + thickness * 0.5, ringAt.at[1] - thickness * 0.75],
    [ringAt.at[0] + thickness * 0.86, ringAt.at[1] + thickness * 0.1],
    [ringAt.at[0] + thickness * 0.98, ringAt.at[1] + thickness * 0.44],
    [ringAt.at[0] + thickness * 0.3, ringAt.at[1] + thickness * 0.34],
    [ringAt.at[0] - thickness * 0.2, ringAt.at[1] + thickness * 0.6],
    [ringAt.at[0] - thickness * 0.96, ringAt.at[1] + thickness * 0.4],
    [ringAt.at[0] - thickness * 0.84, ringAt.at[1] + thickness * 0.05],
  ])
  return [
    ...cap,
    { d: oval(1), fill: 'var(--gill)' },
    { d: folds, fill: 'var(--gill-shade)' },
    ...stem,
    { d: skirt, fill: 'var(--spot)', ink: true },
  ]
}

function drawSpores(mood: PlantMood): Shape[] {
  const [x, y] = SOIL.mushroom
  const sink = { fresh: 0, settled: 0.6, dormant: 2 }[mood]
  const threads = [
    leafPath([x - 6, y - 7], [x - 21, y + 1], 2.2, 3),
    leafPath([x + 5, y - 7], [x + 20, y + 1], 2, -3),
    leafPath([x + 1, y - 6], [x + 6, y + 6], 1.8, 2),
    leafPath([x - 5, y - 6], [x - 10, y + 5], 1.8, -2),
  ].join('')
  const spore = (dx: number, dy: number, r: number, seed: number): Shape[] => [
    { d: cutEllipse(x + dx, y + dy + sink, r, r * 0.92, seed), fill: 'var(--stalk-shade)', ink: true },
    { d: cutEllipse(x + dx - r * 0.2, y + dy - r * 0.22 + sink, r * 0.7, r * 0.6, seed + 1), fill: 'var(--spot)' },
  ]
  return [
    { d: threads, fill: 'var(--stalk)' },
    ...spore(8, -11, 5.6, 111),
    ...spore(-7.5, -11, 6.4, 113),
    ...spore(0.5, -18, 7, 115),
  ]
}

export const Mushroom = memo(function Mushroom({
  stage,
  mood,
}: {
  stage: GrowthStage
  mood: PlantMood
}) {
  if (stage === 0) {
    return (
      <SeedMound at={SOIL.mushroom}>
        <Shapes of={drawSpores(mood)} />
        <Dew beads={[[103, 170, 2.4], [90, 179, 2]]} />
      </SeedMound>
    )
  }
  const cluster = stage === 3 ? FULL_CLUSTER : stage === 2 ? YOUNG_CLUSTER : PINS
  const domeSpot = (toadstool: Toadstool, pose: PlantMood, across: number, up: number): Point => {
    const { place, width, height } = capFrame(toadstool, pose)
    return place(...onDome(across, up, width, height))
  }
  const beads = cluster
    .filter(({ cap }) => cap > 11)
    .map((toadstool, index): Bead => [
      ...domeSpot(toadstool, 'fresh', index % 2 ? 0.12 : -0.34, 0.5),
      toadstool.cap > 20 ? 3 : 1.7,
    ])
  const flecks = cluster.flatMap((toadstool) => [
    domeSpot(toadstool, 'dormant', -0.3, 0.8),
    domeSpot(toadstool, 'dormant', 0.3, 0.62),
    domeSpot(toadstool, 'dormant', 0.05, 0.36),
  ])
  return (
    <Sway from={SOIL.mushroom}>
      {cluster.map((toadstool, index) => (
        <Shapes key={index} of={drawToadstool(toadstool, mood)} />
      ))}
      <Dew beads={beads} />
      <Dust at={flecks} />
    </Sway>
  )
})
