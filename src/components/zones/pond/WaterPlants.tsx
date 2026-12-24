import { TONES } from '../../ground/palette.ts'
import { between, blob, closedPath, seededRandom, tuft } from '../../ground/shapes.ts'
import type { Point, Random } from '../../ground/shapes.ts'
import { POND_TONES } from './tones.ts'

const { reed: REED, iris: IRIS } = POND_TONES

const n = (value: number) => Math.round(value * 10) / 10

/** One clump on the bank. `at` is the middle of its foot, `reach` half its width. */
export interface Clump {
  at: Point
  reach: number
  tall: number
  kind: 'reed' | 'iris'
}

/** A long leaf. `droop` lets its tip hang over, 0 keeps it upright. */
function blade([x, y]: Point, lean: number, tall: number, half: number, droop: number): string {
  const tip: Point = [x + lean, y - tall * (1 - droop)]
  const over = tall * (1 + droop * 0.35)
  return (
    `M${n(x - half * 0.6)} ${n(y)}` +
    `C${n(x - half * 1.2)} ${n(y - tall * 0.45)} ${n(x + lean * 0.42 - half)} ${n(y - over)} ${n(tip[0])} ${n(tip[1])}` +
    `C${n(x + lean * 0.52 + half)} ${n(y - over * 0.9)} ${n(x + half * 1.3)} ${n(y - tall * 0.42)} ${n(x + half * 0.6)} ${n(y)}Z`
  )
}

interface Leaves {
  dark: string
  middle: string
  light: string
}

function leaves(random: Random, { at: [x, y], reach, tall, kind }: Clump): Leaves {
  const layers: Leaves = { dark: '', middle: '', light: '' }
  const full = reach * (kind === 'reed' ? 0.46 : 0.5)
  const order = [['dark', 1], ['middle', 0.8], ['light', 0.4]] as const
  for (const [layer, [name, share]] of order.entries()) {
    const count = Math.round(full * share)
    for (let i = 0; i < count; i += 1) {
      const along = ((i + random()) / count) * 2 - 1
      // The nearest leaves grow in the middle, so the foot of the clump is round.
      const foot: Point = [
        x + along * reach * 0.8,
        y + between(random, -3, 3) + (1 - along * along) * (2 + layer * 3),
      ]
      const height = tall * (1 - Math.abs(along) * 0.3) * between(random, 0.55, 1) * (1 - layer * 0.14)
      const lean = along * tall * 0.34 + between(random, -0.16, 0.16) * tall
      const droop = random() < 0.35 ? between(random, 0.12, 0.34) : 0
      layers[name] += blade(foot, lean, height, kind === 'reed' ? 2.7 : 3.7, droop)
    }
  }
  return layers
}

/** Bulrush stems with their brown heads. */
function bulrushes(random: Random, { at: [x, y], reach, tall }: Clump) {
  const count = Math.max(2, Math.round(reach / 13))
  let [stems, heads, lights] = ['', '', '']
  for (let i = 0; i < count; i += 1) {
    const along = ((i + 0.5 + between(random, -0.3, 0.3)) / count) * 2 - 1
    const height = tall * between(random, 0.92, 1.24)
    const [footX, topX] = [x + along * reach * 0.55, x + along * reach * 1.05]
    const top = y - height
    const long = between(random, 22, 30)
    const bend = y - height * 0.6
    stems +=
      `M${n(footX - 1.5)} ${n(y)}Q${n(footX - 1)} ${n(bend)} ${n(topX - 0.9)} ${n(top - 11)}` +
      `L${n(topX + 0.9)} ${n(top - 11)}Q${n(footX + 2.4)} ${n(bend)} ${n(footX + 1.5)} ${n(y)}Z`
    heads +=
      `M${n(topX - 4.4)} ${n(top + 4)}c0 -7 8.8 -7 8.8 0L${n(topX + 3.6)} ${n(top + long)}` +
      `c-0.6 5 -8.2 5 -8.4 0Z`
    lights +=
      `M${n(topX - 3.2)} ${n(top + 5)}q1.6 -4 2.8 0L${n(topX - 1.6)} ${n(top + long - 2)}` +
      `h-2Z`
  }
  return { stems, heads, lights }
}

/** Petals of one flower around (0, 0): three that hang, two that stand and a warm throat. */
const HANGING = 'M0 0C-5 -5 -17 -3 -18 7C-18 13 -10 14 -7 8C-5 5 -2 3 0 0ZM0 0C5 -5 17 -4 18 6C18 12 11 14 7 8C5 5 2 3 0 0Z'
const FALLING = 'M0 -1C-6 4 -8 14 -2 19C4 21 9 13 6 6C5 3 3 0 0 -1Z'
const STANDING = 'M0 1C-9 -4 -11 -16 -4 -22C1 -17 2 -8 0 1ZM0 1C-1 -8 1 -17 7 -21C13 -14 9 -4 0 1Z'
const THROAT = 'M-1 2C-3 6 -2 10 0 11C3 10 3 5 1 2ZM-5 1L-11 3L-6 4ZM5 1L11 2L6 4Z'

function Iris({ clump, random }: { clump: Clump; random: Random }) {
  const { at: [x, y], reach, tall } = clump
  const count = Math.max(2, Math.round(reach / 11))
  const flowers = Array.from({ length: count }, (_, i) => {
    const along = ((i + 0.5 + between(random, -0.2, 0.2)) / count) * 2 - 1
    const top: Point = [x + along * reach * 1.02, y - tall * between(random, 0.78, 1.14)]
    return { top, foot: x + along * reach * 0.4, size: between(random, 0.78, 0.98), turn: along * 14 }
  })
  const stems = flowers
    .map(({ top, foot }) => `M${n(foot)} ${n(y)}Q${n(foot)} ${n((y + top[1]) / 2)} ${n(top[0])} ${n(top[1])}`)
    .join('')
  return (
    <>
      <path d={stems} fill="none" stroke={REED.shade} strokeWidth={3} strokeLinecap="round" />
      {flowers.map(({ top, size, turn }, index) => (
        <g key={index} transform={`translate(${n(top[0])} ${n(top[1])}) rotate(${n(turn)}) scale(${n(size)})`}>
          <path d={STANDING} fill={IRIS.light} />
          <path d={HANGING} fill={IRIS.shade} />
          <path d={FALLING} fill={IRIS.base} />
          <path d={THROAT} fill={IRIS.heart} />
        </g>
      ))}
    </>
  )
}

/** Reeds and irises along the banks, back to front. */
export function WaterPlants({ clumps, seed }: { clumps: readonly Clump[]; seed: number }) {
  const ordered = [...clumps].sort((a, b) => a.at[1] - b.at[1])
  return ordered.map((clump, index) => {
    const random = seededRandom(seed + 71 + index * 13)
    const { dark, middle, light } = leaves(random, clump)
    const rush = clump.kind === 'reed' ? bulrushes(random, clump) : null
    const [x, y] = clump.at
    const foot = blob(random, [x + 5, y + 4], clump.reach * 1.02, clump.reach * 0.3, 11, 0.12)
    const grass = Array.from({ length: Math.round(clump.reach / 7) }, () => {
      const along = between(random, -0.92, 0.92)
      const edge = y + 7 + Math.sqrt(1 - along * along) * clump.reach * 0.13
      return tuft(random, [x + along * clump.reach, edge], between(random, 13, 22))
    }).join('')
    return (
      <g key={index}>
        <path d={closedPath(foot)} fill={TONES.leaf.shade} opacity={0.55} />
        <path d={dark} fill={REED.shade} />
        {rush && <path d={rush.stems} fill={REED.shade} />}
        <path d={middle} fill={REED.base} />
        {rush && <path d={rush.heads} fill={REED.head} />}
        {rush && <path d={rush.lights} fill={REED.headLight} />}
        {clump.kind === 'iris' && <Iris clump={clump} random={random} />}
        <path d={light} fill={REED.light} />
        <path d={grass} fill={TONES.lawn.shade} />
      </g>
    )
  })
}
