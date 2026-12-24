import { LAYOUTS } from '../../lib/layouts/index.ts'
import type { PlotLayout } from '../../lib/layouts/index.ts'
import type { Carpet, Composition, Shrub } from './compositions.ts'
import { runOn, SEAM } from './onward.ts'
import type { Onward } from './onward.ts'
import { between, seededRandom } from './shapes.ts'
import type { Point, Random } from './shapes.ts'

/** A composition that starts where the one above it stopped. */
export interface Strip extends Composition {
  onward: Onward & { from: number }
}

/** How far the last strip is drawn past its own height, below which nothing more follows. */
const FOREGROUND = 340

/** Which places share a bed. The path always passes through a gap. */
const GROUPS: Record<PlotLayout, readonly (readonly number[][])[]> = {
  wide: [
    [[0, 1], [2], [3, 4, 5]],
    [[0, 1, 2], [3], [4, 5]],
    [[0], [1, 2], [3, 4], [5]],
  ],
  tall: [[[0, 1], [2], [3], [4, 5]]],
}

/** Soil for one or more pots standing next to each other, a little wider wherever it likes. */
function bedAround(random: Random, feet: readonly Point[]): Point[] {
  const [first, last] = [feet[0] ?? [0, 0], feet[feet.length - 1] ?? [0, 0]]
  const back: Point[] = []
  const front: Point[] = []
  feet.forEach(([x, y], index) => {
    const [nextX, nextY] = feet[index + 1] ?? [x, y]
    const [middleX, middleY] = [(x + nextX) / 2, (y + nextY) / 2]
    back.push([x + between(random, -14, 14), y - between(random, 72, 104)])
    front.push([x + between(random, -10, 10), y + between(random, 40, 47)])
    if (nextX === x) return
    back.push([middleX, middleY - between(random, 48, 96)])
    front.push([middleX, middleY + between(random, 18, 42)])
  })
  return [
    [first[0] - between(random, 78, 88), first[1] + between(random, -22, 4)],
    [first[0] - 60, first[1] - between(random, 60, 78)],
    ...back,
    [last[0] + 60, last[1] - between(random, 54, 78)],
    [last[0] + between(random, 78, 88), last[1] + between(random, -22, 4)],
    [last[0] + 56, last[1] + 34],
    ...front.reverse(),
    [first[0] - 56, first[1] + 34],
  ]
}

/** Something low and green in every gap between two pots, and beside a pot that stands alone. */
function carpetsIn(random: Random, feet: readonly Point[]): Carpet[] {
  const spots = feet.slice(1).map(([x, y], index): Point => [(x + (feet[index]?.[0] ?? x)) / 2, y - 16])
  const [x, y] = feet[0] ?? [0, 0]
  if (spots.length === 0) spots.push([x + (random() < 0.5 ? -58 : 58), y - 44])
  return spots.map((at) => {
    const sage = random() < 0.5
    return { at, reach: [between(random, 40, 56), between(random, 17, 25)], sage, blooming: !sage }
  })
}

/** Draws the nth strip below the scene. */
export function stripOf(layout: PlotLayout, index: number, last: boolean): Strip {
  const { width, band } = LAYOUTS.lawn[layout]
  const { height, slots } = band
  const seed = width * 1000 + (index + 1) * 97
  const random = seededRandom(seed)
  const until = height + (last ? FOREGROUND : SEAM)
  const above = index * height
  const lines = runOn(layout, -above, above + SEAM, above + until)

  const groups = GROUPS[layout][index % GROUPS[layout].length] ?? []
  const feet = groups.map((group) => group.map((slot): Point => slots[slot] ?? [0, 0]))
  const path = lines.path.left
    .map(([x, y], n): Point => [(x + (lines.path.right[n]?.[0] ?? x)) / 2, y])
    .filter(([, y]) => y > SEAM && y < until - 16)

  // Something grows at the feet of the lawn on either side, now and then by a bit of old wall.
  const wallSide = index % 3 === 1 ? (index % 2 === 1 ? 'left' : 'right') : null
  const walls: Point[][] = []
  const shrubsAround: Shrub[] = []
  for (const side of ['left', 'right'] as const) {
    const out = (distance: number) => (side === 'left' ? -distance : width + distance)
    const grow = (distance: number, size: number, sage: boolean) => {
      const lowest = height + SEAM - size * 0.44
      const at: Point = [out(distance), between(random, SEAM + size * 1.3, lowest)]
      shrubsAround.push({ at, size, sage, seed: seed + shrubsAround.length + 1 })
    }
    const sage = random() < 0.5
    if (side === wallSide) {
      // Portrait windows end right beside the lawn, where only a sliver of it would show.
      const away = layout === 'wide' ? 0 : 22
      walls.push([[out(away - 8), 86], [out(away + 4), 170], [out(away - 2), height - 44]])
      shrubsAround.push({ at: [out(away + 26), height - 14], size: 34, sage, seed: seed + 61 })
    } else {
      grow(between(random, 40, 70), between(random, 44, 68), sage)
    }
    if ((index % 2 === 0) === (side === 'left')) {
      grow(between(random, 200, 330), between(random, 78, 100), !sage)
    }
    if (!last) continue
    const corner = seed + 71 + shrubsAround.length
    shrubsAround.push({ at: [out(64), height + 168], size: 104, sage: !sage, seed: corner })
  }

  const clumps = feet
    .filter((_, bed) => bed === (index * 2) % feet.length)
    .map((group, n): Shrub => {
      const [x, y] = group[0] ?? [0, 0]
      const at: Point = [x + between(random, 44, 66), y - between(random, 54, 66)]
      return { at, size: between(random, 20, 30), sage: random() < 0.5, seed: seed + 81 + n }
    })

  const { left, right } = lines.lawn
  const inside = (points: Point[]) => (last ? points.filter(([, y]) => y < height + 20) : points)
  const front = last
    ? Array.from({ length: Math.round(width / 170) }, (_, n, all = Math.round(width / 170)): Point => [
        20 + ((n + 0.5) / all) * (width - 40),
        height + between(random, 58, 92),
      ])
    : []

  return {
    width,
    height,
    seed,
    onward: { from: SEAM, until, ...lines },
    lawn: [...inside(left), ...front, ...inside(right).reverse()],
    beds: feet.map((group) => bedAround(random, group)),
    carpets: feet.flatMap((group) => carpetsIn(random, group)),
    clumps,
    path,
    sunlit: path.filter((_, n) => n % 9 === 4).slice(0, layout === 'wide' ? 1 : 2),
    trail: [],
    walls,
    shrubsBehind: [],
    shrubsAround,
  }
}
