import { LAYOUTS } from '../../lib/layouts/index.ts'
import type { PlotLayout } from '../../lib/layouts/index.ts'
import { between, blob, closedPath, seededRandom, shifted } from './shapes.ts'
import type { Point } from './shapes.ts'

/**
 * How the lawn runs on below its scene, strip after strip. Here y counts on from the front edge
 * of the scene without ever starting again. Every drawing works out its own stretch from the
 * same numbers, so the edges, the path and the big patches of colour meet exactly.
 */

/** Neighbours meet a little below the strip, where the front beds and name tags have ended. */
export const SEAM = 40

export interface Onward {
  /** The stretch this drawing shows. The scene has no `from`: it starts at the top by itself. */
  from?: number
  until: number
  /** The amount of detail in a strip is measured against the scene's. */
  sceneHeight: number
  lawn: { left: Point[]; right: Point[] }
  path: { left: Point[]; right: Point[] }
  stones: { at: Point; odd: boolean }[]
  /** Big soft patches, already drawn. They cross the seam, so whoever paints them clips them. */
  meadow: { shade: string; light: string }
  sward: { light: string; shade: string }
}

interface Course {
  width: number
  lawnEdge: [left: number, right: number]
  pathAt: (y: number) => number
  /** Where the first stone below the scene lies. */
  firstStone: number
}

const wave = (y: number, length: number, top: number) => Math.cos(((y - top) / length) * Math.PI * 2)

const COURSES: Record<PlotLayout, Course> = {
  wide: {
    width: 1600,
    lawnEdge: [-26, 1628],
    pathAt: (y) => 810 + 36 * wave(y, 760, 90),
    firstStone: 32,
  },
  tall: {
    width: 900,
    lawnEdge: [-32, 938],
    // Swings from one gap between the beds to the other; the first bend eases out of the scene.
    pathAt: (y) => {
      const swing = 450 + 106 * wave(y, 540, 190)
      const eased = Math.min(1, Math.max(0, y / 150))
      return 424 + (swing - 424) * eased * eased * (3 - 2 * eased)
    },
    firstStone: 32,
  },
}

const PATH_HALF = 44
const STRIDE = 53
const EDGE_STEP = 46
const PATH_STEP = 30
/** Big patches are dealt out in rows this deep; none reaches farther than one row. */
const ROW = 120

/** A steady random number for the nth thing of a kind, wherever it is asked for. */
function chanceOf(kind: number, n: number): number {
  return seededRandom(kind * 100_003 + n * 7919)()
}

const steps = (from: number, to: number, step: number) => {
  const first = Math.floor(from / step) - 1
  return Array.from({ length: Math.ceil(to / step) + 2 - first }, (_, index) => first + index)
}

/**
 * Everything between `from` and `to`, with y moved by `offset` into the drawing's own units.
 */
export function runOn(
  layout: PlotLayout,
  offset: number,
  from: number,
  to: number,
): Omit<Onward, 'from' | 'until'> {
  const { width, lawnEdge, pathAt, firstStone } = COURSES[layout]
  const move = (points: Point[]) => shifted(points, 0, offset)

  const edge = (side: 0 | 1) =>
    move(
      steps(from, to, EDGE_STEP).map((n): Point => {
        const y = n * EDGE_STEP
        const drift = 13 * wave(y, 610, side * 230) + 7 * wave(y, 251, side * 90)
        return [lawnEdge[side] + drift + (chanceOf(1 + side, n) - 0.5) * 11, y]
      }),
    )
  const worn = (side: 1 | -1) =>
    move(
      steps(from, to, PATH_STEP).map((n): Point => {
        const y = n * PATH_STEP
        return [pathAt(y) + side * PATH_HALF * (0.88 + chanceOf(4 + side, n) * 0.28), y]
      }),
    )
  const patches = (kind: number, count: number, spread: Point, reachX: Point, reachY: Point) =>
    steps(from, to, ROW)
      .filter((row) => row >= 0)
      .flatMap((row) => {
        const random = seededRandom(kind * 100_003 + row * 7919)
        return Array.from({ length: count }, () => {
          const y = (row + random()) * ROW
          const reach: Point = [between(random, ...reachX), between(random, ...reachY)]
          const patch = blob(random, [between(random, ...spread), y + offset], ...reach, 10, 0.24)
          return y + reach[1] * 1.24 > from && y - reach[1] * 1.24 < to ? closedPath(patch) : ''
        })
      })
      .join('')

  const meadow: Point = [-1100, width + 1100]
  const sward: Point = [60, width - 60]
  const dabs = Math.round(width / 330)
  return {
    sceneHeight: LAYOUTS.lawn[layout].height,
    lawn: { left: edge(0), right: edge(1) },
    path: { left: worn(-1), right: worn(1) },
    stones: steps(from, to, STRIDE)
      .map((n) => ({ n, y: firstStone + n * STRIDE }))
      .filter(({ n, y }) => n >= 0 && y >= from - 24 && y < to - 24)
      .map(({ n, y }) => ({ at: [pathAt(y), y + offset], odd: n % 2 === 1 })),
    meadow: {
      shade: patches(7, 2, meadow, [150, 340], [28, 70]),
      light: patches(8, 2, meadow, [150, 340], [28, 70]),
    },
    sward: {
      light: patches(9, dabs, sward, [66, 150], [13, 32]),
      shade: patches(10, dabs, sward, [54, 124], [11, 26]),
    },
  }
}

/** Swaps the front of an outline, everything below `cut`, for the two sides that run on. */
export function carryOn(outline: readonly Point[], cut: number, down: Point[], up: Point[]): Point[] {
  const kept = outline.filter(([, y]) => y < cut)
  const last = outline.findIndex(([, y]) => y >= cut)
  const below = (points: Point[]) => points.filter(([, y]) => y >= cut)
  return [...kept.slice(0, last), ...below(down), ...below(up).reverse(), ...kept.slice(last)]
}
