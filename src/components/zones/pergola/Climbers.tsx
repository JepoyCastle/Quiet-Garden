import { between, blob, closedPath, seededRandom } from '../../ground/shapes.ts'
import type { Point, Random } from '../../ground/shapes.ts'
import { TONES } from '../../ground/palette.ts'
import { BEAM, FLOOR, FRAMES, rowsOf } from './frame.ts'
import { bunch, climber, together } from './leaves.ts'
import type { Foliage } from './leaves.ts'
import type { Run } from './Shelves.tsx'
import { PERGOLA_TONES } from './tones.ts'

const { lavender, wood } = PERGOLA_TONES
const { leaf } = TONES

/** Leaves in four flat tones, dark ones first. */
function Leaves({ of }: { of: Foliage }) {
  return (
    <>
      <path d={of.stem} fill={wood.deep} />
      <path d={of.under} fill={leaf.deep} />
      <path d={of.base} fill={leaf.shade} />
      <path d={of.light} fill={leaf.base} />
      <path d={of.lit} fill={leaf.light} />
    </>
  )
}

/** Winds around a post once for every row, so it is in the same place at every seam. */
function around(post: number, rise: number, from: number, to: number, row: number, turn: number): Point[] {
  const steps = Math.max(2, Math.round((to - from) / 24))
  return Array.from({ length: steps + 1 }, (_, step) => {
    const y = from + ((to - from) * step) / steps
    return [post + Math.sin(((y - row) / rise) * Math.PI * 2 + turn) * 13, y]
  })
}

/** The climbers on the posts. */
export function PostClimbers({ layout, seed, top, bottom, rows, ends }: Run) {
  const { rise } = rowsOf(layout)
  const random = seededRandom(seed * 23 + 11)
  const row = rows[0] ?? 0
  const foot = ends ? (rows.at(-1) ?? 0) + FLOOR + 14 : bottom
  const vines = FRAMES[layout].posts.map((post, index) => {
    const line = around(post, rise, top, foot, row, index * 2.2)
    const middle = layout === 'wide' && index === 1
    // Leaves hang down, so none may start just above a seam: the next strip would cut them off.
    const keep = ([, y]: Point) => y < foot - 32 && random() < (middle ? 0.5 : 0.82)
    return climber(random, line, { size: 25, gap: middle ? 16 : 13, thick: 5, keep })
  })
  return <Leaves of={together(vines)} />
}

/** A small drooping cluster of blossom, wide at the top and ending in buds. */
function raceme(random: Random, [x, y]: Point, length: number) {
  const tones = { base: '', light: '', pale: '' }
  for (let down = 0; down < length; down += 5.5) {
    const left = 1 - down / length
    const reach = 3 + 11 * Math.sqrt(left)
    for (let count = 0; count < 1 + left * 3; count += 1) {
      const at: Point = [x + between(random, -reach, reach), y + down + between(random, -3, 3)]
      const size = 2.6 + 3 * left
      const tone = random() < 0.36 ? 'base' : random() < 0.6 ? 'light' : 'pale'
      tones[tone] += closedPath(blob(random, at, size, size * 0.84, 5, 0.16))
    }
  }
  return tones
}

interface Canopy {
  /** Thick growth on top of the beam: where, how far it reaches and how many leaves. */
  bunches: readonly (readonly [x: number, y: number, across: number, down: number, leaves: number])[]
  /** Strands hanging down beside the posts and ropes. */
  strands: readonly (readonly [x: number, length: number])[]
  racemes: readonly (readonly [x: number, y: number, length: number])[]
}

/** Heights are measured from the top of the beam. */
const CANOPIES: Record<Run['layout'], Canopy> = {
  wide: {
    bunches: [
      [-70, -8, 120, 40, 74], [70, -16, 80, 26, 34], [248, 0, 74, 18, 26], [530, -6, 60, 16, 20],
      [742, -10, 74, 26, 34], [846, -8, 90, 28, 40], [1070, 0, 60, 16, 20], [1330, -4, 84, 18, 28],
      [1522, -14, 84, 28, 38], [1660, -6, 124, 42, 76],
    ],
    strands: [[-64, 150], [-26, 96], [260, 62], [776, 74], [826, 104], [1340, 54], [1628, 90], [1672, 164]],
    racemes: [[-92, 22, 92], [-8, 26, 66], [36, 20, 48], [808, 22, 72], [1574, 20, 58], [1646, 26, 96], [1706, 18, 64]],
  },
  tall: {
    bunches: [
      [-10, -10, 110, 38, 66], [120, -8, 64, 20, 24], [300, 2, 64, 17, 22], [470, -8, 60, 16, 20],
      [610, 0, 70, 17, 24], [780, -12, 70, 22, 30], [910, -10, 110, 40, 66],
    ],
    strands: [[34, 104], [300, 58], [604, 48], [864, 86]],
    racemes: [[16, 24, 78], [62, 16, 44], [838, 18, 50], [884, 24, 84]],
  },
}

/** What has climbed over the top and hangs down again. */
export function Canopy({ layout }: { layout: Run['layout'] }) {
  const { rows } = rowsOf(layout)
  const { bunches, strands, racemes } = CANOPIES[layout]
  const beam = (rows[0] ?? 0) + BEAM.top
  const random = seededRandom(layout === 'wide' ? 71 : 72)
  const hanging = strands.map(([x, length]) => {
    const line: Point[] = [
      [x, beam + 14],
      [x + between(random, -5, 5), beam + length * 0.5],
      [x + between(random, -8, 8), beam + length],
    ]
    return climber(random, line, { size: 21, gap: 9, thick: 2.4 })
  })
  const thick = bunches.map(([x, y, across, down, count]) => bunch(random, [x, beam + y], [across, down], count, 28))
  const blossom = racemes.map(([x, y, length]) => raceme(random, [x, beam + y], length))
  const all = (key: 'base' | 'light' | 'pale') => blossom.map((part) => part[key]).join('')
  return (
    <>
      <Leaves of={together(hanging)} />
      <path d={all('base')} fill={lavender.base} />
      <path d={all('light')} fill={lavender.light} />
      <path d={all('pale')} fill={lavender.pale} />
      <Leaves of={together(thick)} />
    </>
  )
}
