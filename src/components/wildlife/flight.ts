import type { Point } from '../../lib/layouts/index.ts'
import type { Random } from '../ground/shapes.ts'

/** One stretch of a butterfly's day: from where it is to where it wants to sit or turn. */
export interface Flight {
  seconds: number
  /** Evenly spread over the whole flight. */
  poses: readonly Pose[]
}

export interface Pose {
  at: Point
  /** Degrees it leans into the way it is going. */
  lean: number
}

const STEP = 0.1
const FULL_LEAN = 42

/** Off and landing gently, with a wandering line and a flutter in between. */
export function planFlight(from: Pose, to: Point, pace: number, random: Random): Flight {
  const [dx, dy] = [to[0] - from.at[0], to[1] - from.at[1]]
  const distance = Math.hypot(dx, dy)
  const seconds = Math.max(1.6, distance / pace + 0.8)
  const count = Math.ceil(seconds / STEP)

  const side = random() < 0.5 ? -1 : 1
  const detour = Math.min(170, distance * 0.42) * side
  const [sideX, sideY] = distance > 0 ? [-dy / distance, dx / distance] : [0, 0]
  const lift = 20 + distance * 0.1
  const flutter = Math.min(9, distance * 0.05)
  const beats = Math.max(1, Math.round(seconds / 1.3))
  const landing = (random() - 0.5) * 24

  const points = Array.from({ length: count + 1 }, (_, step): Point => {
    const t = step / count
    // Slow at both ends, even in the middle.
    const s = t - (Math.sin(2 * Math.PI * t) / (2 * Math.PI)) * 0.8
    const swell = Math.sin(Math.PI * s)
    const across = detour * (swell * 0.7 + Math.sin(2 * Math.PI * s) * 0.45)
    const bob = Math.sin(2 * Math.PI * beats * t) * flutter * swell
    return [
      from.at[0] + dx * s + sideX * across,
      from.at[1] + dy * s + sideY * across - lift * swell + bob,
    ]
  })

  const poses: Pose[] = []
  let lean = from.lean
  points.forEach((at, step) => {
    const before = points[step - 1] ?? at
    const drift = (at[0] - before[0]) / STEP / pace
    const wanted = step > count * 0.86 ? landing : Math.max(-1, Math.min(1, drift)) * FULL_LEAN
    lean += (wanted - lean) * (step === 0 ? 0 : 0.14)
    poses.push({ at, lean })
  })
  return { seconds, poses }
}

export function poseAt({ seconds, poses }: Flight, time: number): Pose {
  const place = Math.min(1, Math.max(0, time / seconds)) * (poses.length - 1)
  const before = poses[Math.floor(place)]
  const after = poses[Math.ceil(place)]
  if (!before || !after) throw new Error('A flight has at least one pose')
  const part = place - Math.floor(place)
  const mix = (a: number, b: number) => a + (b - a) * part
  return {
    at: [mix(before.at[0], after.at[0]), mix(before.at[1], after.at[1])],
    lean: mix(before.lean, after.lean),
  }
}
