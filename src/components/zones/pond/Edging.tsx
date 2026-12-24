import { TONES } from '../../ground/palette.ts'
import { between, blob, closedPath, seededRandom, shifted, tuft, walk } from '../../ground/shapes.ts'
import type { Point, Random } from '../../ground/shapes.ts'
import type { Stretch } from './stretch.ts'
import { POND_TONES } from './tones.ts'

/** A stretch of bank where the grass runs straight into the water: [x, y, half its length]. */
export type SoftBank = readonly [x: number, y: number, reach: number]

interface Stone {
  at: Point
  across: number
  down: number
  /** On the far side of the water, where grass grows behind it and not in front. */
  far: boolean
}

const THICK = 9

/** Mostly middling stones, now and then a boulder with a few pebbles beside it. */
function sizes(random: Random): () => number {
  const queue: number[] = []
  return () => {
    if (queue.length === 0) {
      if (random() < 0.24) {
        queue.push(between(random, 42, 58))
        for (let pebble = 0; pebble < 1 + random() * 2; pebble += 1) queue.push(between(random, 10, 16))
      } else {
        queue.push(between(random, 20, 36))
        if (random() < 0.35) queue.push(between(random, 12, 18))
      }
    }
    return queue.shift() ?? 24
  }
}

/** A smooth line through every point, open at both ends. */
function openPath(points: readonly Point[]): string {
  const [first, ...rest] = points
  if (!first) return ''
  const xy = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`
  let [d, from] = [`M${xy(first)}`, first]
  for (const to of rest) {
    d += `Q${xy(from)} ${xy([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2])}`
    from = to
  }
  return `${d}L${xy(from)}`
}

/** Lays stones side by side along the waterline, as close as they will go. */
function layStones(stretch: Stretch, random: Random, isOpen: (point: Point) => boolean): Stone[] {
  const { water, height, joins, runsOn, crossings } = stretch
  const line = walk(water, 3, true)
  const size = sizes(random)
  const stones: Stone[] = []
  let travelled = 0
  let nextAt = 0
  let next = size()
  for (const [index, [x, y]] of line.entries()) {
    const [ax, ay] = line[(index - 1 + line.length) % line.length] ?? [x, y]
    travelled += index === 0 ? 0 : Math.hypot(x - ax, y - ay)
    if (isOpen([x, y])) {
      nextAt = travelled
      continue
    }
    const [bx, by] = line[(index + 1) % line.length] ?? [x, y]
    const length = Math.hypot(bx - ax, by - ay) || 1
    const [tx, ty] = [(bx - ax) / length, (by - ay) / length]
    const [across, down] = [next, next * between(random, 0.56, 0.68)]
    const alongside = 1 / Math.hypot(tx / across, ty / down)
    if (travelled < nextAt + alongside) continue
    const outward = between(random, 0.3, 0.6) / Math.hypot(ty / across, tx / down)
    const far = tx > 0.35
    stones.push({ at: [x + ty * outward, y - tx * outward], across, down, far })
    if (across > 24 && random() < 0.3) {
      const small = between(random, 9, 17)
      const beside = outward + 1.05 / Math.hypot(ty / across, tx / down) + small * 0.8
      stones.push({
        at: [x + ty * beside + between(random, -10, 10) * tx, y - tx * beside],
        across: small,
        down: small * 0.62,
        far,
      })
    }
    nextAt = travelled + alongside + between(random, 1.5, 6)
    next = size()
  }
  const kept = stones.filter(
    ({ at, down }) =>
      (!joins || at[1] - down > 24) && (!runsOn || at[1] + down + THICK < height - 12),
  )
  if (!joins && !runsOn) return kept
  const [left, right] = crossings
  return [left - 8, right + 8].flatMap((x) => {
    const beside = kept.filter(({ at }) => Math.abs(at[0] - x) < 50)
    const first = Math.min(...beside.map(({ at, down }) => at[1] - down))
    const last = Math.max(...beside.map(({ at, down }) => at[1] + down))
    return [
      // One on either side to cover the seam with the stretch above.
      ...(joins ? [{ at: [x, SEAM_Y] as Point, ...SEAM_STONE, far: false }] : []),
      ...(joins ? pebbles(random, x, SEAM_Y + SEAM_STONE.down, first) : []),
      ...(runsOn ? pebbles(random, x, last, height + SEAM_Y - SEAM_STONE.down - THICK) : []),
    ]
  }).concat(kept)
}

const SEAM_Y = 4
const SEAM_STONE = { across: 34, down: 20 }

/** Fills the bank where a stone was left out because it would have crossed a seam. */
function pebbles(random: Random, x: number, from: number, to: number): Stone[] {
  const gap = to - from
  if (!(gap > 12 && gap < 200)) return []
  const count = Math.max(1, Math.round(gap / 24))
  return Array.from({ length: count }, (_, index) => {
    const down = Math.min(12, gap / count / 2 + 0.5)
    return {
      at: [x + between(random, -4, 4), from + ((index + 0.5) / count) * gap],
      across: down * between(random, 1.4, 1.75),
      down,
      far: false,
    }
  })
}

export interface EdgingProps {
  stretch: Stretch
  soft?: readonly SoftBank[]
  /** Where there is no bank at all, because the water carries on. */
  isMouth?: (point: Point) => boolean
}

/** The ring of stones around the pond, mossy in places and broken by banks of grass. */
export function Edging({ stretch, soft = [], isMouth = () => false }: EdgingProps) {
  const { seed, water } = stretch
  const random = seededRandom(seed + 31)
  const isSoft = ([x, y]: Point) =>
    soft.some(([softX, softY, reach]) => Math.hypot(x - softX, y - softY) < reach)
  const stones = layStones(stretch, random, (point) => isMouth(point) || isSoft(point)).map((stone, index) => ({
    ...stone,
    outline: blob(random, stone.at, stone.across, stone.down, 9, 0.1),
    tone: index % 5 === 0 ? 'shade' : index % 5 === 2 ? 'light' : 'base',
  }))
  const tops = (tone: string) =>
    stones
      .filter((stone) => stone.tone === tone)
      .map(({ outline }) => closedPath(outline))
      .join('')
  const all = (draw: (stone: (typeof stones)[number]) => string) => stones.map(draw).join('')
  const moss = stones
    .filter(({ across }) => across > 21 && random() < 0.32)
    .map(({ at: [x, y], across, down }) => {
      const side = random() < 0.5 ? -1 : 1
      const centre: Point = [x + side * across * 0.38, y - down * 0.34]
      return {
        cap: closedPath(blob(random, centre, across * 0.52, down * 0.56, 9, 0.2)),
        light: closedPath(
          blob(random, [centre[0] - across * 0.08, centre[1] - down * 0.12], across * 0.32, down * 0.3, 8, 0.24),
        ),
      }
    })
  const grass = (far: boolean, chance: number, tall: number) =>
    all((stone) => {
      if (stone.far !== far || random() > chance) return ''
      const [x, y] = stone.at
      const foot: Point = far
        ? [x + between(random, -0.8, 0.8) * stone.across, y - stone.down * 0.6]
        : [x + between(random, -0.9, 0.9) * stone.across, y + stone.down + THICK + 1]
      return tuft(random, foot, tall * between(random, 0.8, 1.3))
    })

  // Where no stones lie, turf hangs over the edge and grass leans out from it.
  const line = walk(water, 12, true)
  const verges = soft.map(([softX, softY, reach]) =>
    line.flatMap(([x, y], index) => {
      if (Math.hypot(x - softX, y - softY) > reach + 10) return []
      const [nextX, nextY] = line[(index + 1) % line.length] ?? [x, y]
      const [dx, dy] = [nextX - x, nextY - y]
      const length = Math.hypot(dx, dy) || 1
      const at: Point = [x + between(random, -2, 2), y + between(random, -2, 2)]
      return [{ at, inland: [dy / length, -dx / length] as Point, near: dx < -4 }]
    }),
  )
  // The near bank is seen from behind, so its overhang does not show.
  const lips = verges.map((verge) => verge.filter(({ near }) => !near))
  const strokes = (parts: typeof verges, dx: number, dy: number, back = 0) =>
    parts
      .map((part) =>
        openPath(part.map(({ at: [x, y], inland }) => [x + dx + inland[0] * back, y + dy + inland[1] * back])),
      )
      .join('')
  const fringe = (chance: number, tall: number) =>
    verges
      .flat()
      .filter(() => random() < chance)
      .map(({ at: [x, y] }) => {
        const foot: Point = [x + between(random, -6, 6), y + between(random, 1, 12)]
        return tuft(random, foot, tall * between(random, 0.7, 1.35))
      })
      .join('')

  return (
    <g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={strokes(lips, 5, 13)} stroke={POND_TONES.water.under} strokeWidth={22} opacity={0.5} />
        <path d={strokes(lips, 1, 6)} stroke={TONES.leaf.shade} strokeWidth={21} />
        <path d={strokes(verges, 0, -1, 1)} stroke={TONES.lawn.shade} strokeWidth={22} />
        <path d={strokes(verges, -1, -2, 13)} stroke={TONES.lawn.base} strokeWidth={34} />
      </g>
      <path d={fringe(0.5, 25)} fill={TONES.leaf.shade} />
      <path d={fringe(0.5, 21)} fill={TONES.lawn.light} />
      <path d={fringe(0.3, 17)} fill={TONES.lawn.pale} />

      <path d={grass(true, 0.8, 26)} fill={TONES.lawn.shade} />
      <path d={grass(true, 0.6, 21)} fill={TONES.lawn.light} />
      <path d={all(({ outline }) => closedPath(shifted(outline, 5, 15)))} fill={TONES.shadow} opacity={0.2} />
      <path d={all(({ outline }) => closedPath(shifted(outline, 0.5, THICK)))} fill={TONES.stone.deep} />
      <path d={tops('shade')} fill={POND_TONES.stone} />
      <path d={tops('base')} fill={TONES.stone.base} />
      <path d={tops('light')} fill={TONES.stone.light} />
      <path
        d={all(({ at: [x, y], across, down }) =>
          closedPath(blob(random, [x - across * 0.15, y - down * 0.2], across * 0.68, down * 0.58, 7, 0.15)),
        )}
        fill={TONES.stone.pale}
        opacity={0.6}
      />
      <path
        d={all(({ at: [x, y], across, down }) =>
          closedPath(blob(random, [x + across * 0.34, y + down * 0.34], across * 0.26, down * 0.16, 5, 0.2)),
        )}
        fill={TONES.stone.shade}
        opacity={0.55}
      />
      <path d={moss.map(({ cap }) => cap).join('')} fill={TONES.leaf.base} opacity={0.75} />
      <path d={moss.map(({ light }) => light).join('')} fill={TONES.leaf.light} opacity={0.9} />
      <path d={grass(false, 0.75, 19)} fill={TONES.lawn.shade} />
      <path d={grass(false, 0.5, 16)} fill={TONES.lawn.pale} />
    </g>
  )
}
