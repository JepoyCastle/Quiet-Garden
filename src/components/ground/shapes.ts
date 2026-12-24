/**
 * Helpers for drawing soft, hand-cut shapes. Everything is deterministic: the same seed always
 * gives the same garden, so nothing shifts between renders.
 */

export type Point = readonly [x: number, y: number]
export type Random = () => number

/** Mulberry32: tiny, and even enough for scattering grass. */
export function seededRandom(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function between(random: Random, low: number, high: number): number {
  return low + random() * (high - low)
}

export function pick<T>(random: Random, options: readonly [T, ...T[]]): T {
  return options[Math.floor(random() * options.length)] ?? options[0]
}

const round = (value: number) => Math.round(value * 10) / 10

function at(points: readonly Point[], index: number): Point {
  const point = points[(index + points.length) % points.length]
  if (!point) throw new Error('A shape needs at least one point')
  return point
}

/**
 * A smooth closed outline through every point (Catmull-Rom as cubic curves). Written with
 * relative steps, which keeps a drawing made of thousands of small leaves a good deal lighter.
 */
export function closedPath(points: readonly Point[]): string {
  const start = at(points, 0)
  let [penX, penY] = [round(start[0]), round(start[1])]
  let d = `M${penX} ${penY}`
  const step = (x: number, y: number) => `${round(x - penX)} ${round(y - penY)}`
  for (let i = 0; i < points.length; i += 1) {
    const [before, from] = [at(points, i - 1), at(points, i)]
    const [to, after] = [at(points, i + 1), at(points, i + 2)]
    d +=
      `c${step(from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6)}` +
      ` ${step(to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6)}` +
      ` ${step(to[0], to[1])}`
    penX = round(to[0])
    penY = round(to[1])
  }
  return `${d}Z`
}

export function straightPath(points: readonly Point[]): string {
  return `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}Z`
}

function spline(p0: number, p1: number, p2: number, p3: number, t: number): number {
  return (
    0.5 *
    (2 * p1 +
      (p2 - p0) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t +
      (3 * p1 - p0 - 3 * p2 + p3) * t * t * t)
  )
}

/** Walks a smooth curve through the points and returns a point about every `step` units. */
export function walk(points: readonly Point[], step: number, closed = false): Point[] {
  const last = points.length - 1
  const get = (index: number) =>
    closed ? at(points, index) : at(points, Math.min(last, Math.max(0, index)))
  const walked: Point[] = []
  let travelled = step
  let previous = get(0)
  for (let i = 0; i < (closed ? points.length : last); i += 1) {
    const [p0, p1, p2, p3] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    const pieces = Math.max(8, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2))
    for (let piece = 0; piece < pieces; piece += 1) {
      const t = piece / pieces
      const here: Point = [spline(p0[0], p1[0], p2[0], p3[0], t), spline(p0[1], p1[1], p2[1], p3[1], t)]
      travelled += Math.hypot(here[0] - previous[0], here[1] - previous[1])
      previous = here
      if (travelled >= step) {
        walked.push(here)
        travelled = 0
      }
    }
  }
  if (!closed) walked.push(get(last))
  return walked
}

/** The same outline with a slightly unsteady hand. */
export function handCut(points: readonly Point[], random: Random, wobble: number, step = 28): Point[] {
  return walk(points, step, true).map(([x, y]) => [
    x + between(random, -wobble, wobble),
    y + between(random, -wobble, wobble) * 0.7,
  ])
}

/** A roughly elliptical pebble, clump or patch. */
export function blob(
  random: Random,
  [x, y]: Point,
  radiusX: number,
  radiusY: number,
  corners = 8,
  wobble = 0.16,
): Point[] {
  const turn = random() * Math.PI * 2
  return Array.from({ length: corners }, (_, corner) => {
    const angle = turn + ((corner + between(random, -0.2, 0.2)) / corners) * Math.PI * 2
    const reach = 1 + between(random, -wobble, wobble)
    return [x + Math.cos(angle) * radiusX * reach, y + Math.sin(angle) * radiusY * reach]
  })
}

/** A petal, crumb or clover leaf: too small to see its corners, at a third of a blob's weight. */
export function speck(random: Random, [x, y]: Point, radiusX: number, radiusY: number): string {
  const [across, tilt] = [round(radiusX * 2), round(between(random, -0.5, 0.5) * radiusY)]
  const bulge = round(radiusY * between(random, 1.15, 1.5))
  return (
    `M${round(x - radiusX)} ${round(y)}c0 ${-bulge} ${across} ${round(tilt - bulge)} ${across} ${tilt}` +
    `s${-across} ${round(bulge - tilt)} ${-across} ${-tilt}Z`
  )
}

export function shifted(points: readonly Point[], dx: number, dy: number): Point[] {
  return points.map(([x, y]) => [x + dx, y + dy])
}

export function isInside([x, y]: Point, outline: readonly Point[]): boolean {
  let inside = false
  for (let i = 0; i < outline.length; i += 1) {
    const [ax, ay] = at(outline, i)
    const [bx, by] = at(outline, i - 1)
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
  }
  return inside
}

export interface Area {
  left: number
  top: number
  right: number
  bottom: number
}

/** Up to `count` points that keep their distance from each other and pass `accept`. */
export function scatter(
  random: Random,
  area: Area,
  count: number,
  gap: number,
  accept: (point: Point) => boolean,
): Point[] {
  const kept: Point[] = []
  for (let attempt = 0; attempt < count * 12 && kept.length < count; attempt += 1) {
    const point: Point = [between(random, area.left, area.right), between(random, area.top, area.bottom)]
    const crowded = kept.some(([x, y]) => Math.hypot(point[0] - x, (point[1] - y) * 1.6) < gap)
    if (!crowded && accept(point)) kept.push(point)
  }
  return kept
}

/** A few blades of grass fanning up from one point. */
export function tuft(random: Random, [x, y]: Point, height: number): string {
  const blades = 3 + Math.floor(random() * 3)
  let d = ''
  for (let blade = 0; blade < blades; blade += 1) {
    const spread = blade / (blades - 1) - 0.5
    const lean = spread * height * 0.9 + between(random, -0.12, 0.12) * height
    const tall = height * (1 - Math.abs(spread) * 0.55) * between(random, 0.8, 1.1)
    const foot = x + spread * height * 0.34
    const half = height * 0.07
    d +=
      `M${round(foot - half)} ${round(y)}` +
      `q${round(lean * 0.2)} ${round(-tall * 0.6)} ${round(half + lean)} ${round(-tall)}` +
      `q${round(half - lean * 0.65)} ${round(tall * 0.5)} ${round(half - lean)} ${round(tall)}Z`
  }
  return d
}
