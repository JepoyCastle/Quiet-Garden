import type { Composition } from './compositions.ts'
import { TONES } from './palette.ts'
import { between, blob, closedPath, pick, seededRandom, straightPath, walk } from './shapes.ts'
import type { Point, Random } from './shapes.ts'

const HEIGHT = 54
const THICKNESS = 34
const COURSES = [0, 17, 32, 45]

interface WallLine {
  /** Foot of the wall on the garden side, one point every few units. */
  foot: Point[]
  /** The same points on the far side of the wall. */
  back: Point[]
  /** Height at each point; the wall settles lower towards its end. */
  rise: number[]
}

function measure(line: Point[], centre: Point): WallLine {
  const foot = walk(line, 3)
  const back = foot.map(([x, y], index): Point => {
    const [ax, ay] = foot[Math.max(0, index - 3)] ?? [x, y]
    const [bx, by] = foot[Math.min(foot.length - 1, index + 3)] ?? [x, y]
    const length = Math.hypot(bx - ax, by - ay) || 1
    const across: Point = [(by - ay) / length, -(bx - ax) / length]
    const away = across[0] * (x - centre[0]) + across[1] * (y - centre[1]) > 0 ? 1 : -1
    return [x + across[0] * THICKNESS * away, y + across[1] * THICKNESS * 0.62 * away]
  })
  const rise = foot.map((_, index) => {
    const left = (foot.length - index) / foot.length
    return HEIGHT * (left > 0.3 ? 1 : 0.62 + (left / 0.3) * 0.38)
  })
  return { foot, back, rise }
}

function drawWall(line: Point[], centre: Point, random: Random) {
  const { foot, back, rise } = measure(line, centre)
  const last = foot.length - 1
  const clamp = (index: number) => Math.min(last, Math.max(0, Math.round(index)))
  const faceAt = (index: number, up: number): Point => {
    const i = clamp(index)
    const [x, y] = foot[i] ?? [0, 0]
    return [x, y - (up / HEIGHT) * (rise[i] ?? HEIGHT)]
  }
  const topAt = (index: number, across: number, lift = 0): Point => {
    const i = clamp(index)
    const [fx, fy] = foot[i] ?? [0, 0]
    const [bx, by] = back[i] ?? [0, 0]
    return [fx + (bx - fx) * across, fy + (by - fy) * across - (rise[i] ?? HEIGHT) - lift]
  }
  const jitter = ([x, y]: Point, amount: number): Point => [
    x + between(random, -amount, amount),
    y + between(random, -amount, amount),
  ]

  const face = { light: '', base: '', shade: '' }
  const glints: string[] = []
  COURSES.forEach((from, course) => {
    const to = COURSES[course + 1] ?? HEIGHT
    for (let index = -between(random, 0, 8); index < last; ) {
      const length = between(random, 7, 17)
      const [start, end] = [index + 0.7, index + length - 0.7]
      const bulge = between(random, -0.8, 1.2)
      const corners = [
        faceAt(start, from + 1.4), faceAt((start + end) / 2, from + 0.8 - bulge), faceAt(end, from + 1.4),
        faceAt(end, to - 1.2), faceAt((start + end) / 2, to - 0.6 + bulge), faceAt(start, to - 1.2),
      ].map((point) => jitter(point, 0.9))
      const tone = pick(random, ['base', 'base', 'light', 'shade', 'base', 'shade'] as const)
      face[tone] += closedPath(corners)
      if (random() < 0.5) {
        glints.push(
          closedPath([
            faceAt(start + 1, to - 3), faceAt((start + end) / 2, to - 2), faceAt(end - 2, to - 3),
            faceAt((start + end) / 2, to - 5.5),
          ]),
        )
      }
      index += length
    }
  })

  // The end of the wall, turned towards us.
  const [endFoot, endBack] = [foot[last] ?? [0, 0], back[last] ?? [0, 0]]
  COURSES.forEach((from, course) => {
    const to = COURSES[course + 1] ?? HEIGHT
    const split = course % 2 ? 0.36 : 0.6
    for (const [near, far] of [[0, split], [split, 1]] as const) {
      const corner = (across: number, up: number): Point => [
        endFoot[0] + (endBack[0] - endFoot[0]) * across,
        endFoot[1] + (endBack[1] - endFoot[1]) * across - (up / HEIGHT) * (rise[last] ?? HEIGHT),
      ]
      const stone = [
        corner(near + 0.03, from + 1.4), corner(far - 0.03, from + 1.4),
        corner(far - 0.03, to - 1), corner(near + 0.03, to - 1),
      ]
      face[near === 0 ? 'base' : 'shade'] += closedPath(stone.map((point) => jitter(point, 0.7)))
    }
  })

  const caps = { pale: '', light: '', base: '' }
  let lips = ''
  const moss: string[] = []
  for (let index = -1; index < last; ) {
    const length = between(random, 11, 21)
    const [start, end] = [index + 0.5, index + length - 0.5]
    const lift = between(random, 2, 5)
    const near = between(random, -0.2, -0.08)
    const far = between(random, 0.98, 1.1)
    const middle = (start + end) / 2
    const outline = [
      topAt(start, near, lift), topAt(middle, near - 0.05, lift), topAt(end, near, lift),
      topAt(end + 0.2, 0.5, lift), topAt(end, far, lift), topAt(middle, far + 0.04, lift),
      topAt(start, far, lift), topAt(start - 0.2, 0.5, lift),
    ].map((point) => jitter(point, 1))
    lips += closedPath(outline.map(([x, y]) => [x, y + 7]))
    caps[pick(random, ['light', 'pale', 'light', 'base'] as const)] += closedPath(outline)
    // Moss gathers in the joints and creeps over the front lip.
    if (random() < 0.36) {
      const joint = topAt(end, near + 0.16, lift - 2)
      for (let count = 0; count < 3; count += 1) {
        const [x, y] = joint
        const size = between(random, 4, 9)
        const pad: Point = [x + between(random, -11, 11), y + between(random, -3, 4)]
        moss.push(closedPath(blob(random, pad, size, size * 0.52, 8, 0.2)))
      }
    }
    index += length
  }

  const shadowCast = (dx: number, dy: number) =>
    straightPath([...back, ...foot.map(([x, y]): Point => [x + dx, y + dy]).reverse()])
  const outlineTop = foot.map((_, index) => topAt(index, 1))
  return {
    shadow: shadowCast(22, 17),
    penumbra: shadowCast(32, 27),
    gaps: straightPath([...foot, ...outlineTop.reverse()]),
    face,
    glints: glints.join(''),
    lips,
    caps,
    moss: moss.join(''),
  }
}

/** A low dry-stone wall that folds around the back of the garden. */
export function StoneWall({ composition }: { composition: Composition }) {
  const { width, height, seed, walls } = composition
  const random = seededRandom(seed + 23)
  return walls.map((line, index) => {
    const wall = drawWall(line, [width / 2, height * 0.7], random)
    return (
      <g key={index}>
        <path d={wall.penumbra} fill={TONES.shadow} opacity={0.09} />
        <path d={wall.shadow} fill={TONES.shadow} opacity={0.17} />
        <path d={wall.gaps} fill={TONES.stone.gap} />
        <path d={wall.face.shade} fill={TONES.stone.deep} />
        <path d={wall.face.base} fill={TONES.stone.shade} />
        <path d={wall.face.light} fill={TONES.stone.base} />
        <path d={wall.glints} fill={TONES.stone.light} opacity={0.45} />
        <path d={wall.lips} fill={TONES.stone.deep} />
        <path d={wall.caps.base} fill={TONES.stone.base} />
        <path d={wall.caps.light} fill={TONES.stone.light} />
        <path d={wall.caps.pale} fill={TONES.stone.pale} />
        <path d={wall.moss} fill={TONES.leaf.light} opacity={0.85} />
      </g>
    )
  })
}
