import { LAYOUTS } from '../../../lib/layouts/index.ts'
import type { PlotLayout } from '../../../lib/layouts/index.ts'
import { BAY, POND_SHORES } from '../../../lib/layouts/pond.ts'
import { between, seededRandom, walk } from '../../ground/shapes.ts'
import type { Point, Random } from '../../ground/shapes.ts'

/** The piece of pond in one drawing: the scene, or one of the strips below it. */
export interface Stretch {
  layout: PlotLayout
  width: number
  height: number
  /** Painted from here... */
  top: number
  /** ...to here. */
  bottom: number
  /** It joins the stretch above, so things may stick out over the top edge but not under it. */
  joins: boolean
  /** Another stretch follows, which paints over whatever hangs below the bottom edge. */
  runsOn: boolean
  /** The waterline, clockwise. */
  water: Point[]
  /** Where it crosses the seams, left and right. */
  crossings: Point
  seed: number
}

/** Water that carries on below has to be cut off somewhere out of sight. */
const OUT_OF_SIGHT = 130
/** Near a seam the banks run straight, so that any two stretches meet. */
const STRAIGHT = 70
/** The strip in which the banks of a scene that runs on find their way to the seam. */
const HOMEWARD = 170

function unsteady(points: Point[], random: Random, calm: (y: number) => number): Point[] {
  return walk(points, 30, true).map(([x, y]) => [
    x + between(random, -3, 3) * calm(y),
    y + between(random, -2, 2) * calm(y),
  ])
}

export function sceneStretch(layout: PlotLayout, extended: boolean): Stretch {
  const { width, height } = LAYOUTS.pond[layout]
  const { around, front, left, right } = POND_SHORES[layout]
  const end = height + OUT_OF_SIGHT
  const nearBank: Point[] = extended
    ? [
        [right, height - HOMEWARD], [right, height - STRAIGHT], [right, height], [right, end],
        [right, end * 2], [left, end * 2], [left, end], [left, height], [left, height - STRAIGHT], [left, height - HOMEWARD],
      ]
    : front.map(([x, y]) => [x, height + y])
  const calm = (y: number) => (extended ? Math.min(1, Math.max(0, (height - STRAIGHT - y) / 60)) : 1)
  return {
    layout,
    width,
    height,
    top: -700,
    bottom: extended ? height : height + 500,
    joins: false,
    runsOn: extended,
    water: unsteady([...around, ...nearBank], seededRandom(width + 3), calm),
    crossings: [left, right],
    seed: width,
  }
}

export interface BandStretch extends Stretch {
  /** The tips of the headlands on the left and the right. */
  headlands: readonly [left: Point, right: Point]
}

export function bandStretch(layout: PlotLayout, index: number, last: boolean): BandStretch {
  const { width, band } = LAYOUTS.pond[layout]
  const { bandFront, left, right } = POND_SHORES[layout]
  const { height } = band
  const seed = width + 101 * (index + 1)
  const random = seededRandom(seed)
  // One small headland on either side, and shallow bays before and after it.
  const headlands: Point = [between(random, 120, height - 140), between(random, 120, height - 140)]
  const wander = (side: 0 | 1, y: number) => {
    const away = (y - headlands[side]) / 64
    const calm = Math.min(1, Math.max(0, Math.min(y, last ? y : height - y) / 60 - 0.2))
    return calm * (Math.exp(-away * away) * (BAY + 10) - 12)
  }
  const steps = Math.round(height / 42)
  const side = Array.from({ length: steps + 1 }, (_, step) => (step / steps) * height)
  const [above, below] = [-OUT_OF_SIGHT, height + OUT_OF_SIGHT]
  const straight = side.filter((y) => !last || y < height - 110)
  const water: Point[] = [
    ...(last ? [] : ([[left, below * 2], [left, below]] as const)),
    ...[...straight].reverse().map((y): Point => [left + wander(0, y), y]),
    // Twice, so that the turn from one bank to the other cannot bend the water that shows.
    [left, above], [left, above * 2], [right, above * 2], [right, above],
    ...straight.map((y): Point => [right - wander(1, y), y]),
    ...(last
      ? bandFront.map(([x, y]): Point => [x, height + y])
      : ([[right, below], [right, below * 2]] as const)),
  ]
  const calm = (y: number) => Math.min(1, Math.max(0, (Math.min(y, last ? y : height - y) - 40) / 40))
  return {
    layout,
    width,
    height,
    top: -1,
    bottom: last ? height + 160 : height,
    joins: true,
    runsOn: !last,
    water: unsteady(water, random, calm),
    crossings: [left, right],
    headlands: [
      [left + BAY - 4, headlands[0]],
      [right - BAY + 4, headlands[1]],
    ],
    seed,
  }
}

/** The waterline moved away from the water by about `by`, with a hand's wobble. */
export function outset({ water, height, joins, runsOn }: Stretch, random: Random, by: number): Point[] {
  return water.map(([x, y], index) => {
    const before = water[(index - 1 + water.length) % water.length] ?? [x, y]
    const after = water[(index + 1) % water.length] ?? [x, y]
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]]
    const length = Math.hypot(dx, dy) || 1
    const still = (joins && y < 50) || (runsOn && y > height - 50)
    const reach = (by * (still ? 1 : between(random, 0.8, 1.2))) / length
    return [x + dy * reach, y - dx * reach * 0.8]
  })
}

/** Whether something reaching `up` and `down` from `y` stays clear of the seams. */
export function fits({ top, bottom, joins, runsOn }: Stretch, y: number, up: number, down: number): boolean {
  return (!joins || y - up > top) && (!runsOn || y + down < bottom)
}
