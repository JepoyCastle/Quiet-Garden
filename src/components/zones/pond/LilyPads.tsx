import { between, isInside, seededRandom } from '../../ground/shapes.ts'
import type { Point, Random } from '../../ground/shapes.ts'
import { POND_TONES } from './tones.ts'

const { pad: TONE, water: WATER } = POND_TONES

/** Seen from a little above. */
const FLATNESS = 0.56

const n = (value: number) => Math.round(value * 10) / 10

/** A round leaf with a soft rim and its slit turned to `facing` radians. */
export function padPath([x, y]: Point, radius: number, facing: number, rims: readonly number[]): string {
  const steps = rims.length - 1
  const at = (turn: number, reach: number): Point => [
    x + Math.cos(facing + turn) * radius * reach,
    y + Math.sin(facing + turn) * radius * reach * FLATNESS,
  ]
  const point = ([px, py]: Point) => `${n(px)} ${n(py)}`
  const step = (Math.PI * 2 - 0.5) / steps
  // Each piece of rim bends around the corner its two ends would meet in.
  const bend = 1 / Math.cos(step / 2)
  let d = `M${point(at(0.06, 0.1))}L${point(at(0.25, rims[0] ?? 1))}`
  for (let i = 1; i <= steps; i += 1) {
    const [from, to] = [rims[i - 1] ?? 1, rims[i] ?? 1]
    d += `Q${point(at(0.25 + (i - 0.5) * step, ((from + to) / 2) * bend))} ${point(at(0.25 + i * step, to))}`
  }
  return `${d}Z`
}

interface Pad {
  at: Point
  radius: number
  facing: number
  rims: number[]
  rust: boolean
}

/** Whether there is open water at a point and that far around it. */
type IsWet = (point: Point, around: number) => boolean

export interface PadCluster {
  at: Point
  count: number
}

function growCluster(random: Random, { at: [x, y], count }: PadCluster, isWet: IsWet): Pad[] {
  const pads: Pad[] = []
  for (let attempt = 0; attempt < count * 14 && pads.length < count; attempt += 1) {
    const radius = pads.length === 0 ? between(random, 25, 31) : between(random, 11, 23)
    const spread = pads.length === 0 ? 0 : 26 + pads.length * 11
    const turn = random() * Math.PI * 2
    const at: Point = [x + Math.cos(turn) * spread * 1.25, y + Math.sin(turn) * spread * 0.62]
    const free = pads.every(
      (other) => Math.hypot(at[0] - other.at[0], (at[1] - other.at[1]) / FLATNESS) > radius + other.radius + 3,
    )
    if (!free || !isWet(at, radius + 20)) continue
    pads.push({
      at,
      radius,
      facing: random() * Math.PI * 2,
      rims: Array.from({ length: 9 }, () => between(random, 0.94, 1.05)),
      rust: random() < 0.2,
    })
  }
  return pads
}

/** Fine lines from the middle of a leaf to its rim. */
function veins({ at: [x, y], radius, facing }: Pad): string {
  return [1.2, 2.2, 3.14, 4.1, 5.1]
    .map((turn) => {
      const [dx, dy] = [Math.cos(facing + turn) * radius, Math.sin(facing + turn) * radius * FLATNESS]
      return `M${n(x + dx * 0.14)} ${n(y + dy * 0.14)}L${n(x + dx * 0.72)} ${n(y + dy * 0.72)}`
    })
    .join('')
}

export interface LilyPadsProps {
  clusters: readonly PadCluster[]
  /** The waterline; no pad climbs over it. */
  water: readonly Point[]
  seed: number
}

/** Small wild lily pads. Nobody planted these; they never flower. */
export function LilyPads({ clusters, water, seed }: LilyPadsProps) {
  const random = seededRandom(seed + 53)
  const isWet: IsWet = ([x, y], around) =>
    [[-1, 0], [1, 0], [0, -1.2], [0, 0.8]].every(([dx = 0, dy = 0]) =>
      isInside([x + dx * around, y + dy * around], water),
    )
  const pads = clusters.flatMap((cluster) => growCluster(random, cluster, isWet))
  const draw = (rust: boolean, scale: number) =>
    pads
      .filter((pad) => pad.rust === rust)
      .map(({ at: [x, y], radius, facing, rims }) => {
        const lift = (1 - scale) * radius * 0.4
        return padPath([x - lift, y - lift], radius * scale, facing, rims)
      })
      .join('')
  const shadows = pads
    .map(({ at: [x, y], radius, facing, rims }) => padPath([x + 4, y + 7], radius, facing, rims))
    .join('')
  // A scatter of duckweed keeps the pads company.
  const duckweed = clusters
    .flatMap(({ at: [x, y], count }) =>
      Array.from({ length: count * 4 }, () => {
        const at: Point = [x + between(random, -84, 84), y + between(random, -34, 34)]
        const size = between(random, 1.6, 3)
        if (!isWet(at, 20)) return ''
        const [half, long] = [n(size * 0.5), n(size)]
        return `M${n(at[0])} ${n(at[1])}h${long}l${half} ${half}l${-long} ${half}l${-long} ${-half}Z`
      }),
    )
    .join('')

  return (
    <g>
      <path d={shadows} fill={WATER.under} opacity={0.4} />
      <path d={duckweed} fill={TONE.light} />
      <path d={draw(false, 1)} fill={TONE.base} />
      <path d={draw(true, 1)} fill={TONE.rust} />
      <path d={draw(false, 0.8)} fill={TONE.light} />
      <path d={draw(true, 0.8)} fill={TONE.rustLight} />
      <path d={pads.map(veins).join('')} stroke={TONE.vein} strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
    </g>
  )
}
