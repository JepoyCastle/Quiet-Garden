import type { PlotLayout } from '../../../lib/layouts/index.ts'
import { between, blob, closedPath, seededRandom } from '../../ground/shapes.ts'
import type { Point, Random } from '../../ground/shapes.ts'
import { FLOOR, FRAMES, PLANK, POST_HALF, rowsOf } from './frame.ts'
import { board, grain, upright } from '../timber.ts'
import { PERGOLA_TONES } from './tones.ts'

const { wood, rope, iron, slat, lavender, sun } = PERGOLA_TONES

/** A run of the pergola between two heights. */
export interface Run {
  layout: PlotLayout
  seed: number
  top: number
  bottom: number
  /** The feet of the pots on every plank in this run. */
  rows: readonly number[]
  /** The rack ends here: no hooks, ropes or trellis below the last plank. */
  ends: boolean
}

/** The slats of the trellis, thin and pale so that the pots stay in front. */
export function Trellis({ layout, seed, top, bottom, rows, ends }: Run) {
  const { width, rise } = rowsOf(layout)
  const { mesh, posts } = FRAMES[layout]
  const random = seededRandom(seed * 13 + 5)
  const foot = ends ? (rows.at(-1) ?? 0) + FLOOR - 4 : bottom
  const [uprights, lying] = [{ face: '', shade: '' }, { face: '', shade: '' }]
  const middle = width / 2
  for (let step = 0.5; step * mesh[0] < middle - 20; step += 1) {
    for (const x of [step * mesh[0], width - step * mesh[0]]) {
      uprights.shade += upright(random, { left: x + 1, right: x + 7, top, bottom: foot }, 0.6)
      uprights.face += upright(random, { left: x - 5, right: x + 3.5, top, bottom: foot }, 0.9)
    }
  }
  // Counted from the planks, so the pattern falls the same way in every strip.
  const first = (rows[0] ?? 0) + 52 - rise * 2
  for (let y = first; y < foot; y += mesh[1]) {
    if (y < top + 8 || y > foot - 8) continue
    const reach = { left: posts[0] ?? 0, right: posts.at(-1) ?? width }
    lying.shade += board(random, { ...reach, top: y + 2, bottom: y + 8 }, 0.8)
    lying.face += board(random, { ...reach, top: y - 5, bottom: y + 3.5 }, 0.9)
  }
  if (ends) {
    const sill = { left: posts[0] ?? 0, right: posts.at(-1) ?? width }
    lying.shade += board(random, { ...sill, top: foot - 9, bottom: foot + 3 }, 0.9)
    lying.face += board(random, { ...sill, top: foot - 15, bottom: foot - 3 }, 0.9)
  }
  return (
    <>
      <path d={uprights.shade} fill={slat.shade} />
      <path d={uprights.face} fill={slat.light} />
      <path d={lying.shade} fill={slat.shade} />
      <path d={lying.face} fill={slat.light} />
    </>
  )
}

/** Coins of light and pools of lavender shade that fall through the leaves overhead. */
export function Dapple({ layout, seed, top, bottom, rows, ends }: Run) {
  const { width } = rowsOf(layout)
  const random = seededRandom(seed * 17 + 2)
  let [pools, coins] = ['', '']
  for (const row of rows) {
    for (const [left, right] of FRAMES[layout].planks) {
      // The shade of the plank itself, lying on the trellis just below it.
      pools += closedPath([
        [left + 14, row + 20], [(left + right) / 2, row + 24], [right + 6, row + 20],
        [right + 10, row + 44 + between(random, -4, 4)], [right - 180, row + 50 + between(random, -5, 5)],
        [(left + right) / 2, row + 45 + between(random, -5, 5)], [left + 160, row + 51 + between(random, -5, 5)],
        [left + 20, row + 42],
      ])
    }
  }
  // Light comes through the leaves in handfuls, each falling a little further down to the right.
  // It stays between the planks and inside the strip, so none of it is cut off at a seam.
  const bays = [...rows, ...(ends ? [] : [bottom + 26])].map((row, index) => ({
    from: Math.max(top + 26, (rows[index - 1] ?? -Infinity) + 74),
    to: row - 42,
  }))
  for (const { from, to } of bays) {
    const fall = Math.min(112, (to - from) * 0.8)
    for (let x = between(random, 10, 120); x < width - 130; x += between(random, 170, 300)) {
      const y = between(random, from, to - fall)
      const dim = between(random, 0.7, 1.15) * (0.55 + (fall / 112) * 0.45)
      for (let step = 0; step < 4; step += 1) {
        const at: Point = [x + step * 24, y + (step / 3) * fall * 0.75]
        pools += closedPath(blob(random, at, 44 * dim, 22 * dim, 9, 0.22))
      }
      for (let coin = 0; coin < 9; coin += 1) {
        const along = random()
        const at: Point = [x + 60 + along * 90 + between(random, -20, 20), y + along * fall + between(random, -9, 9)]
        const reach = between(random, 3.5, 13) * dim
        coins += closedPath(blob(random, at, reach, reach * 0.66, 6, 0.14))
      }
    }
  }
  return (
    <>
      <path d={pools} fill={lavender.base} opacity={0.2} />
      <path d={coins} fill={sun} opacity={0.5} />
    </>
  )
}

function rings(random: Random, area: { left: number; right: number; top: number; bottom: number }) {
  let d = ''
  for (let count = 0; count < 2; count += 1) {
    const at: Point = [between(random, area.left + 6, area.right - 6), between(random, area.top, area.bottom)]
    d += closedPath(blob(random, at, 3.4, 6, 7, 0.14))
  }
  return d
}

export function Posts({ layout, seed, top, bottom }: Omit<Run, 'rows' | 'ends'>) {
  const random = seededRandom(seed * 7 + 41)
  const parts = FRAMES[layout].posts.map((x) => {
    const [left, right] = [x - POST_HALF, x + POST_HALF]
    const inside = { left: left + 8, right: right - 9, top: top + 16, bottom: bottom - 16 }
    return {
      shade: upright(random, { left, right, top, bottom }, 1.2),
      face: upright(random, { left, right: right - 9, top, bottom }, 1.2),
      light: upright(random, { left, right: left + 7, top, bottom }, 0.9),
      grain: grain(random, inside, (bottom - top) / 34, 46) + rings(random, inside),
    }
  })
  const all = (key: 'shade' | 'face' | 'light' | 'grain') => parts.map((part) => part[key]).join('')
  return (
    <>
      <path d={all('shade')} fill={wood.shade} />
      <path d={all('face')} fill={wood.base} />
      <path d={all('light')} fill={wood.light} />
      <path d={all('grain')} fill={wood.shade} opacity={0.6} />
    </>
  )
}

/** One turn of the twist, small and slanting. */
function twist(x: number, top: number, bottom: number): string {
  let d = ''
  for (let y = top + 4; y < bottom - 4; y += 11) d += `M${x - 3} ${y + 4}l6-5v3l-6 5Z`
  return d
}

/** Ropes, planks and the hooks under them. `from` is where the ropes come down from. */
export function Planks({ layout, seed, top, bottom, rows, ends }: Run) {
  const { planks, ropes } = FRAMES[layout]
  const { columns } = rowsOf(layout)
  const random = seededRandom(seed * 11 + 19)
  const last = rows.at(-1) ?? 0
  const foot = ends ? last + PLANK.bottom + 8 : bottom
  const parts = rows.flatMap((row) =>
    planks.map(([left, right]) => {
      const [back, edge, under] = [row + PLANK.back, row + PLANK.edge, row + PLANK.bottom]
      const inside = { left: left + 10, right: right - 10 }
      return {
        top: board(random, { left: left + 4, right: right - 4, top: back, bottom: edge + 3 }, 1),
        edge: board(random, { left, right, top: edge, bottom: under }, 1.2),
        under: board(random, { left: left + 2, right: right + 1, top: under - 6, bottom: under + 2 }, 1),
        lip: board(random, { left: left + 1, right: right - 1, top: edge - 1, bottom: edge + 3 }, 0.8),
        onTop: grain(random, { ...inside, top: back + 4, bottom: edge - 3 }, 16, 70),
        onEdge: grain(random, { ...inside, top: edge + 7, bottom: under - 7 }, 14, 80),
        worn: grain(random, { ...inside, top: back + 3, bottom: edge - 4 }, 9, 110),
      }
    }),
  )
  const all = (key: keyof (typeof parts)[number]) => parts.map((part) => part[key]).join('')
  const knots = rows.flatMap((row) =>
    ropes.map((x) => closedPath(blob(random, [x, row + PLANK.bottom + 5], 6.5, 6, 8, 0.1))),
  )
  // Every row but the very last has another row of baskets below it.
  const hooks = (ends ? rows.slice(0, -1) : rows).flatMap((row) => columns.map((x) => hook(x, row + PLANK.bottom)))
  return (
    <>
      <path d={hooks.join('')} fill="none" stroke={iron} strokeWidth={3} strokeLinecap="round" />
      <path d={all('under')} fill={wood.deep} />
      <path d={all('top')} fill={wood.light} />
      <path d={all('worn')} fill={wood.pale} />
      <path d={all('onTop')} fill={wood.base} opacity={0.7} />
      <path d={all('edge')} fill={wood.base} />
      <path d={all('lip')} fill={wood.pale} />
      <path d={all('onEdge')} fill={wood.shade} opacity={0.55} />
      <path
        d={ropes.map((x) => `M${x - 3} ${top}H${x + 3}V${foot}H${x - 3}Z`).join('') + knots.join('')}
        fill={rope.light}
      />
      <path d={ropes.map((x) => twist(x, top, foot)).join('')} fill={rope.shade} opacity={0.8} />
    </>
  )
}

/** A screw eye with an S-hook in it, reaching down to where the cords of a basket begin. */
export function hook(x: number, y: number): string {
  return `M${x} ${y}v5M${x} ${y + 5}c6 1 6 8 0 8c-7 1-6 8 0 8c4 0 5-3 4-5`
}
