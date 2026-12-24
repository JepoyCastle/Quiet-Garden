import type { Point, Water } from '../../lib/layouts/index.ts'
import { isInside } from '../ground/shapes.ts'
import type { Area, Random } from '../ground/shapes.ts'

type Edge = readonly [from: Point, to: Point]

/** Something in the middle of the water, round but seen at a slant. */
export interface Island {
  at: Point
  /** Half its width. */
  reach: number
}

/** How much flatter round things look than they are wide. */
const FLATNESS = 0.56

/** Several patches of water taken together. Where they overlap they are one. */
export interface Basin {
  bounds: Area
  islands: readonly Island[]
  edges: readonly Edge[]
  outlines: readonly (readonly Point[])[]
}

/** How finely an edge is searched for the part of it that lies inside another patch. */
const PIECE = 16

export function createBasin(waters: readonly Water[], islands: readonly Island[] = []): Basin {
  const outlines = waters.map((water) => water.outline)
  const edges = outlines.flatMap((outline, index) => {
    const others = outlines.filter((_, other) => other !== index)
    return outline.flatMap((to, corner) => shoreOf([outline.at(corner - 1) ?? to, to], others))
  })
  return { outlines, edges, islands, bounds: boundsOf(outlines.flat()) }
}

/** An edge without the stretches where another patch of water runs across it. */
function shoreOf([from, to]: Edge, others: readonly (readonly Point[])[]): Edge[] {
  const count = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / PIECE))
  const at = (part: number): Point => [
    from[0] + (to[0] - from[0]) * part,
    from[1] + (to[1] - from[1]) * part,
  ]
  const shore: Edge[] = []
  let start: number | null = null
  for (let piece = 0; piece <= count; piece += 1) {
    const middle = at((piece + 0.5) / count)
    const dry = piece < count && !others.some((other) => isInside(middle, other))
    if (dry) start ??= piece
    else if (start !== null) {
      shore.push([at(start / count), at(piece / count)])
      start = null
    }
  }
  return shore
}

export function boundsOf(points: readonly Point[]): Area {
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    right: Math.max(...xs),
    bottom: Math.max(...ys),
  }
}

export function isWater({ outlines }: Basin, point: Point): boolean {
  return outlines.some((outline) => isInside(point, outline))
}

/** How far a point is from the shore; negative on land. */
export function depthAt(basin: Basin, point: Point): number {
  let nearest = Infinity
  for (const edge of basin.edges) nearest = Math.min(nearest, squaredDistance(edge, point))
  const offshore = Math.sqrt(nearest) * (isWater(basin, point) ? 1 : -1)
  return basin.islands.reduce(
    (depth, { at, reach }) =>
      Math.min(depth, Math.hypot(point[0] - at[0], (point[1] - at[1]) / FLATNESS) - reach),
    offshore,
  )
}

function squaredDistance([[ax, ay], [bx, by]]: Edge, [x, y]: Point): number {
  const [dx, dy] = [bx - ax, by - ay]
  const along = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)
  const part = Math.min(1, Math.max(0, along))
  return (x - ax - dx * part) ** 2 + (y - ay - dy * part) ** 2
}

/** The same water, but only the shore around one place, which is all a fish has to know. */
export function basinAround(basin: Basin, point: Point, reach: number): Basin {
  return { ...basin, edges: basin.edges.filter((edge) => squaredDistance(edge, point) < reach ** 2) }
}

export function overlap(a: Area, b: Area): Area | null {
  const area = {
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  }
  return area.left < area.right && area.top < area.bottom ? area : null
}

/** A random place in the water at least `clear` from the shore, or null if none turns up. */
export function placeInWater(basin: Basin, within: Area, clear: number, random: Random): Point | null {
  const area = overlap(basin.bounds, within)
  if (!area) return null
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const point: Point = [
      area.left + random() * (area.right - area.left),
      area.top + random() * (area.bottom - area.top),
    ]
    if (depthAt(basin, point) >= clear) return point
  }
  return null
}
