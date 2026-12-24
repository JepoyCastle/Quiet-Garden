import { cos, seededRandom, sin } from './geometry.ts'
import type { Point } from './geometry.ts'

/*
 * Leaves, fruit and pebbles, cut out of single curves: a scallop or half a
 * stalk is one curve, so a plant full of leaves stays light.
 */

/** Closed outline through every other point; the points in between are what the edge bows toward. */
export function curvePath(points: readonly Point[]): string {
  const spots = [...points, points[0]!].map(
    ([x, y]) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`,
  )
  return `M${spots[0]}Q${spots.slice(1).join(' ')}Z`
}

/** A round thing cut out by hand, in six curves. */
export function blob(cx: number, cy: number, rx: number, ry: number, seed: number, wobble = 0.05) {
  const random = seededRandom(seed)
  return curvePath(
    Array.from({ length: 12 }, (_, index): Point => {
      const reach = (index % 2 ? 1.155 : 1) * (1 + (random() - 0.5) * wobble)
      return [cx + cos(index * 30) * rx * reach, cy + sin(index * 30) * ry * reach]
    }),
  )
}

/** Maps a spot on a leaf to the page: 0..1 along it, and units to the right of its midline. */
export type Place = (along: number, across: number) => Point

/** A flat leaf or stalk that sets off at `heading` and has turned by `bend` degrees at its end. */
export function bentPlace(at: Point, heading: number, length: number, bend: number): Place {
  const turn = Math.abs(bend) < 1 ? 1 : bend
  const radius = (length * 180) / (Math.PI * turn)
  return (along, across) => {
    const here = heading + turn * along
    return [
      at[0] + radius * (cos(heading) - cos(here)) + cos(here) * across,
      at[1] - radius * (sin(here) - sin(heading)) + sin(here) * across,
    ]
  }
}

/**
 * One side of a leaf from stalk to tip, as [along, half width]: first a point the edge bows
 * toward, then a corner, and so on in turn, ending with a bow.
 */
export type LeafEdge = readonly (readonly [along: number, half: number])[]

export function leafOutline(place: Place, edge: LeafEdge, width: number): string {
  const side = (hand: 1 | -1) => edge.map(([along, half]) => place(along, half * width * hand))
  return curvePath([place(0, 0), ...side(1), place(1, 0), ...side(-1).reverse()])
}

/** The half of a leaf that looks to the upper left: 1 is its right side, -1 its left. */
export const sunnySide = (heading: number): 1 | -1 => (cos(heading - 53) > 0 ? -1 : 1)

/** A light patch on one half of a leaf. */
export function leafSun(place: Place, width: number, side: 1 | -1): string {
  return curvePath([
    place(0.08, side * width * 0.1),
    place(0.42, side * width * 1.24),
    place(0.92, side * width * 0.06),
    place(0.5, side * width * 0.1),
  ])
}

/** A thin stalk along the midline, tapering from one half width to the other. */
export function stalkPath(place: Place, from: number, to: number, end = 1): string {
  const bow = (hand: 1 | -1): Point => {
    const [a, b, c] = [
      place(0, from * hand),
      place(end / 2, ((from + to) / 2) * hand),
      place(end, to * hand),
    ]
    return [2 * b[0] - (a[0] + c[0]) / 2, 2 * b[1] - (a[1] + c[1]) / 2]
  }
  return curvePath([
    place(0, -from),
    bow(-1),
    place(end, -to),
    place(end + 0.02, 0),
    place(end, to),
    bow(1),
    place(0, from),
    place(0, 0),
  ])
}
