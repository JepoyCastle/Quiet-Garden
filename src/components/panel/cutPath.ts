/** Geometry for shapes that look cut by hand rather than drawn by a computer. */

export interface Point {
  x: number
  y: number
}

export type Random = () => number

/** A repeatable random source, so the same tag keeps the same grain every time it opens. */
export function seededRandom(seed: string): Random {
  let state = 2166136261
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

const round = (value: number) => Math.round(value * 10) / 10

/** Closed path that bends around each point, touching the midpoints between them. */
export function softPath(points: Point[]): string {
  const middle = (index: number) => {
    const a = points[index % points.length]!
    const b = points[(index + 1) % points.length]!
    return `${round((a.x + b.x) / 2)} ${round((a.y + b.y) / 2)}`
  }
  const curves = points.map(
    (point, index) => `Q${round(point.x)} ${round(point.y)} ${middle(index)}`,
  )
  return `M${middle(points.length - 1)}${curves.join('')}Z`
}

interface RoughenOptions {
  /** How far, in pixels, the cut may stray from a straight line. */
  stray?: number
  /** How soft the corners are. */
  corner?: number
}

/** Walks round a polygon and lets each side wander a little, as scissors or a saw would. */
export function roughen(
  corners: Point[],
  random: Random,
  { stray = 1.4, corner = 9 }: RoughenOptions = {},
): Point[] {
  return corners.flatMap((from, index) => {
    const to = corners[(index + 1) % corners.length]!
    const length = Math.hypot(to.x - from.x, to.y - from.y)
    if (length === 0) return [from]
    const along = { x: (to.x - from.x) / length, y: (to.y - from.y) / length }
    const at = (distance: number, offset: number): Point => ({
      x: from.x + along.x * distance - along.y * offset,
      y: from.y + along.y * distance + along.x * offset,
    })
    const inset = Math.min(corner, length / 3)
    const between = Math.floor((length - inset * 2) / 58)
    const wander = Array.from({ length: Math.max(0, between) }, (_, step) => {
      const even = inset + ((length - inset * 2) * (step + 1)) / (between + 1)
      return at(even + (random() - 0.5) * 22, (random() - 0.5) * 2 * stray)
    })
    return [from, at(inset, 0), ...wander, at(length - inset, 0)]
  })
}

/** A lumpy round shape, for knots and moss. */
export function blob(centre: Point, width: number, height: number, random: Random): Point[] {
  const count = 7
  return Array.from({ length: count }, (_, index) => {
    const angle = ((index + random() * 0.5) / count) * Math.PI * 2
    const reach = 0.95 + random() * 0.3
    return {
      x: centre.x + Math.cos(angle) * width * reach,
      y: centre.y + Math.sin(angle) * height * reach,
    }
  })
}
