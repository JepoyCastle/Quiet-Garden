/**
 * Small drawing kit for the plants. Every function returns the same number of path commands
 * for the same number of points, so paths can morph smoothly when only the mood changes.
 */

export type Point = readonly [x: number, y: number]

const DEGREE = Math.PI / 180

export const sin = (degrees: number) => Math.sin(degrees * DEGREE)
export const cos = (degrees: number) => Math.cos(degrees * DEGREE)
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount

const n = (value: number) => String(Math.round(value * 10) / 10)
const xy = ([x, y]: Point) => `${n(x)} ${n(y)}`

/** Repeatable pseudo-random numbers in [0, 1), so hand-drawn wobble never jumps around. */
export function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Soft closed outline through all points (Catmull-Rom). */
export function closedPath(points: readonly Point[]): string {
  const count = points.length
  const at = (index: number) => points[(index + count) % count]!
  let path = `M${xy(at(0))}`
  for (let i = 0; i < count; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    path += `C${xy(c1)} ${xy(c2)} ${xy(p2)}`
  }
  return `${path}Z`
}

/** An ellipse as if cut out with scissors. */
export function cutEllipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  wobble = 0.05,
): string {
  const random = seededRandom(seed)
  const steps = 11
  return closedPath(
    Array.from({ length: steps }, (_, i): Point => {
      const angle = (i / steps) * 360 + random() * 10
      const reach = 1 + (random() - 0.5) * 2 * wobble
      return [cx + cos(angle) * rx * reach, cy + sin(angle) * ry * reach]
    }),
  )
}

/** Pointed leaf from `base` to `tip`; `bend` pushes the belly sideways for a slight curve. */
export function leafPath(base: Point, tip: Point, width: number, bend = 0): string {
  const dx = tip[0] - base[0]
  const dy = tip[1] - base[1]
  const length = Math.hypot(dx, dy) || 1
  const [nx, ny] = [-dy / length, dx / length]
  const along = (t: number, side: number): Point => [
    base[0] + dx * t + nx * side,
    base[1] + dy * t + ny * side,
  ]
  const half = width * 0.66
  return (
    `M${xy(base)}C${xy(along(0.2, bend + half))} ${xy(along(0.7, bend + half))} ${xy(tip)}` +
    `C${xy(along(0.7, bend - half))} ${xy(along(0.2, bend - half))} ${xy(base)}Z`
  )
}

export interface SpinePoint {
  at: Point
  /** Direction of travel, in degrees clockwise from straight up. */
  heading: number
  /** 0 at the base, 1 at the tip. */
  t: number
}

/**
 * Walks a line from `base`, starting out at `heading`. `turn(t)` says how many degrees it
 * has turned by then, with t running from 0 to 1.
 */
export function growSpine(
  base: Point,
  heading: number,
  length: number,
  turn: (t: number) => number,
  steps: number,
): SpinePoint[] {
  const spine: SpinePoint[] = [{ at: base, heading: heading + turn(0), t: 0 }]
  let [x, y] = base
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const direction = heading + turn((i - 0.5) / steps)
    x += (sin(direction) * length) / steps
    y -= (cos(direction) * length) / steps
    spine.push({ at: [x, y], heading: heading + turn(t), t })
  }
  return spine
}

/** A stem with thickness: `width(t)` gives the full width along the spine. */
export function ribbonPath(spine: readonly SpinePoint[], width: (t: number) => number): string {
  const edge = (side: 1 | -1) =>
    spine.map(({ at, heading, t }): Point => {
      const half = (width(t) / 2) * side
      return [at[0] + cos(heading) * half, at[1] + sin(heading) * half]
    })
  return closedPath([...edge(-1), ...edge(1).reverse()])
}
