import { TONES } from '../../ground/palette.ts'
import type { Point } from '../../ground/shapes.ts'
import { Stones } from './Stones.tsx'
import type { PlacedStone } from './Stones.tsx'
import { POND_TONES } from './tones.ts'

const HALF = 168
const RISE = 50
/** How far the far edge of the deck lies above the near one. */
const DEPTH = 34
const PLANKS = 19

const { wood: WOOD } = TONES

const n = (value: number) => Math.round(value * 10) / 10

/** Height of the near edge of the deck above the banks. */
const arch = (x: number) => -RISE * (1 - (x / HALF) ** 2)
/** The far edge is a little shorter, being farther away. */
const farX = (x: number) => x * 0.94

/** A strip that follows the arch, `from` and `to` measured down from the deck's near edge. */
function strip(from: number, to: number, half = HALF, far = false): string {
  const steps = 14
  const line = (offset: number): Point[] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const x = -half + (i / steps) * half * 2
      return [far ? farX(x) : x, arch(x) + offset - (far ? DEPTH : 0)]
    })
  const points = [...line(from), ...line(to).reverse()]
  return `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`
}

function planks(accept: (index: number) => boolean, part = 1): string {
  return Array.from({ length: PLANKS }, (_, index) => index)
    .filter(accept)
    .map((index) => {
      const at = (edge: number) => -HALF + (edge / PLANKS) * HALF * 2
      const [left, right] = [at(index) + 0.8, at(index + part) - (part === 1 ? 0.8 : 0)]
      return (
        `M${n(left)} ${n(arch(left) + 1)}L${n(farX(left))} ${n(arch(left) - DEPTH + (index % 2))}` +
        `L${n(farX(right))} ${n(arch(right) - DEPTH + (index % 2))}L${n(right)} ${n(arch(right) + 1)}Z`
      )
    })
    .join('')
}

const POSTS = [-150, -76, 0, 76, 150]
const RAIL = 46

function posts(far: boolean, side: 'whole' | 'lit' | 'cap'): string {
  return POSTS.map((along) => {
    const x = far ? farX(along) : along
    const foot = arch(along) + (far ? -DEPTH + 3 : 9)
    const top = arch(along) - RAIL - (far ? DEPTH + 3 : 6)
    const half = far ? 4.4 : 6
    if (side === 'cap') {
      return (
        `M${n(x - half - 2)} ${n(top + 2)}L${n(x - half)} ${n(top - 5)}` +
        `L${n(x + half - 1)} ${n(top - 6)}L${n(x + half + 2.5)} ${n(top + 1)}Z`
      )
    }
    const right = side === 'lit' ? x - half * 0.1 : x + half
    return (
      `M${n(x - half)} ${n(foot)}L${n(x - half + 0.6)} ${n(top)}` +
      `L${n(right)} ${n(top)}L${n(right + 0.4)} ${n(foot + 1)}Z`
    )
  }).join('')
}

/** Slabs the ends of the bridge rest on, and the boulders that hold them in place. */
const SLABS: readonly PlacedStone[] = [[[-186, -14], 34], [[186, -13], 32]]
const BOULDERS: readonly PlacedStone[] = [
  [[-172, 13], 34], [[-128, 20], 17], [[170, 15], 31], [[208, 10], 18],
]

/** An old arched footbridge. `at` is the middle of its near side, level with the banks. */
export function Bridge({ at: [x, y] }: { at: Point }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Stones stones={SLABS} seed={41} />
      <path d={strip(-DEPTH, 14, 150)} fill={POND_TONES.water.under} />
      <path d={strip(8, 22, 128)} fill={WOOD.deep} />

      <path d={strip(-RAIL - 4, -RAIL + 2, 158, true)} fill={WOOD.shade} />
      <path d={strip(-24, -20, 150, true)} fill={WOOD.shade} />
      <path d={posts(true, 'whole')} fill={WOOD.shade} />
      <path d={posts(true, 'cap')} fill={WOOD.base} />

      <path d={strip(-DEPTH, 2)} fill={WOOD.deep} />
      <path d={planks((index) => index % 3 !== 1)} fill={WOOD.light} />
      <path d={planks((index) => index % 3 === 1)} fill={WOOD.base} />
      <path d={planks((index) => index % 4 === 0, 0.3)} fill={WOOD.pale} />
      <path d={strip(0, 13)} fill={WOOD.shade} />
      <path d={strip(0, 4)} fill={WOOD.pale} />

      <path d={strip(-25, -20, 154)} fill={WOOD.base} />
      <path d={posts(false, 'whole')} fill={WOOD.shade} />
      <path d={posts(false, 'lit')} fill={WOOD.base} />
      <path d={strip(-RAIL - 4, -RAIL + 5, 164)} fill={WOOD.base} />
      <path d={strip(-RAIL - 4, -RAIL, 164)} fill={WOOD.pale} />
      <path d={posts(false, 'cap')} fill={WOOD.pale} />
      <Stones stones={BOULDERS} seed={43} />
    </g>
  )
}
