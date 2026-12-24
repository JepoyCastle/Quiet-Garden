import { clipOf, endsBefore, nearness } from './compositions.ts'
import type { Composition } from './compositions.ts'
import { carryOn } from './onward.ts'
import { TONES } from './palette.ts'
import { between, blob, closedPath, seededRandom, shifted, tuft, walk } from './shapes.ts'
import type { Point, Random } from './shapes.ts'

/** Vertical distances look shorter from this angle. */
const FORESHORTEN = 0.62

/** Points spaced evenly as a visitor would step, not as they appear on screen. */
function strides(path: readonly Point[], stride: number): Point[] {
  const flat = path.map(([x, y]): Point => [x, y / FORESHORTEN])
  return walk(flat, stride).map(([x, y]) => [x, y * FORESHORTEN])
}

/** Outline of a strip along a line, with slightly ragged edges. */
function ribbon(random: Random, line: readonly Point[], halfWidthAt: (y: number) => number): Point[] {
  const side = (direction: 1 | -1) =>
    line.map(([x, y], index): Point => {
      const [ax, ay] = line[Math.max(0, index - 1)] ?? [x, y]
      const [bx, by] = line[Math.min(line.length - 1, index + 1)] ?? [x, y]
      const length = Math.hypot(bx - ax, by - ay) || 1
      const reach = direction * halfWidthAt(y) * between(random, 0.86, 1.16)
      return [x - ((by - ay) / length) * reach, y + ((bx - ax) / length) * reach * FORESHORTEN]
    })
  return [...side(1), ...side(-1).reverse()]
}

/** Where the worn grass of the scene starts to follow the lines that run on, above the seam. */
const HANDOVER = 100

function drawStone(random: Random, [x, y]: Point, base: number, odd: boolean) {
  const scale = base * between(random, 0.86, 1.12)
  const centre: Point = [x + (odd ? 9 : -9) * scale + between(random, -4, 4), y]
  return {
    top: blob(random, centre, 32 * scale, 18.5 * scale, 8, 0.1),
    facet: blob(random, [centre[0] - 6 * scale, centre[1] - 4 * scale], 20 * scale, 9.5 * scale, 7, 0.18),
    fleck: blob(random, [centre[0] + 11 * scale, centre[1] + 5 * scale], 8 * scale, 3 * scale, 6, 0.25),
    grass: tuft(random, [centre[0] + between(random, -28, 28) * scale, y + 21 * scale], 11 * scale),
  }
}

export function SteppingStones({ composition }: { composition: Composition }) {
  const { height, seed, path, trail, onward } = composition
  const strip = onward?.from !== undefined
  const random = seededRandom(seed + 11)
  const scaleAt = (y: number) => (strip ? 1.08 : 0.8 + nearness(y, height) * 0.28)

  const worn = walk(path, 30)
  const ownEdge = strip ? [] : ribbon(random, worn, (y) => 40 * scaleAt(y))
  const wornEdge = onward
    ? carryOn(ownEdge, strip ? -Infinity : onward.until - HANDOVER, onward.path.left, onward.path.right)
    : ownEdge
  // Far away the trail narrows quickly, which pushes the meadow back.
  const [, trailStart] = trail[0] ?? [0, 0]
  const trailEdge = trail.length
    ? closedPath(ribbon(random, walk(trail, 30), (y) => Math.max(7, 30.2 + (y - trailStart) * 0.075)))
    : ''

  const spots = strip
    ? onward.stones
    : strides(path, 86).slice(1).map((at, index) => ({ at, odd: index % 2 === 1 }))
  const stones = spots
    .map(({ at, odd }) => ({ y: at[1], ...drawStone(random, at, scaleAt(at[1]), odd) }))
    .filter(({ y }) => endsBefore(composition, y, 24))
  const grit = worn.flatMap(([x, y]) =>
    Array.from({ length: 4 }, () =>
      closedPath(blob(random, [x + between(random, -42, 42), y + between(random, -14, 14)], 2.6, 1.7, 5, 0.25)),
    ),
  )
  const all = (shapes: Point[][]) => shapes.map((shape) => closedPath(shape)).join('')
  const tops = stones.map(({ top }) => top)

  return (
    <g>
      {trailEdge && <path d={trailEdge} fill={TONES.gravel.base} opacity={0.5} />}
      <g clipPath={clipOf(composition, 'lawn')}>
        <path d={closedPath(wornEdge)} fill={TONES.gravel.base} opacity={0.62} />
        <path d={closedPath(shifted(wornEdge, -5, -4))} fill={TONES.gravel.light} opacity={0.4} />
      </g>
      <path d={grit.join('')} fill={TONES.stone.pale} opacity={0.7} />
      <path d={all(tops.map((top) => shifted(top, 5, 9)))} fill={TONES.shadow} opacity={0.2} />
      <path d={all(tops.map((top) => shifted(top, 0, 5)))} fill={TONES.stone.deep} />
      <path d={all(tops.filter((_, index) => index % 3 !== 1))} fill={TONES.stone.light} />
      <path d={all(tops.filter((_, index) => index % 3 === 1))} fill={TONES.stone.base} />
      <path d={all(stones.map(({ facet }) => facet))} fill={TONES.stone.pale} opacity={0.75} />
      <path d={all(stones.map(({ fleck }) => fleck))} fill={TONES.stone.shade} opacity={0.5} />
      <path d={stones.map(({ grass }) => grass).join('')} fill={TONES.lawn.shade} />
    </g>
  )
}
