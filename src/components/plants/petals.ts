import { closedPath, cos, sin } from './geometry.ts'
import type { Point } from './geometry.ts'

/**
 * Petals and fleshy leaves are placed in a simple 3D space and then flattened, so that
 * opening and closing a bloom foreshortens the way a real one does.
 */

export interface Bloom {
  center: Point
  /** Where we look from: 90 is straight down into the bloom, 0 is level with it. */
  tilt: number
  /** Lean of the whole bloom on the page, in degrees clockwise. */
  roll: number
}

interface Petal {
  /** Compass position around the bloom; 90 points away from the viewer. */
  azimuth: number
  /** 0 lies flat, 90 stands straight up. */
  elevation: number
  /** Extra elevation gained between base and tip. */
  curl: number
  length: number
  /** Distance from the middle of the bloom to where the petal starts. */
  inset?: number
}

export interface PlacedPetal {
  /** Maps petal coordinates (0..1 along, units across) onto the page. */
  place: (along: number, across: number) => Point
  /** How much morning light the visible face catches, 0..1. */
  light: number
}

export function placePetal(bloom: Bloom, petal: Petal): PlacedPetal {
  const { azimuth, elevation, curl, length, inset = 0 } = petal
  const bend = Math.abs(curl) < 1 ? 1 : curl
  const perRadian = 180 / (Math.PI * bend)

  const place = (along: number, across: number): Point => {
    const reach =
      inset + length * perRadian * (sin(elevation + bend * along) - sin(elevation))
    const height = length * perRadian * (cos(elevation) - cos(elevation + bend * along))
    const x = reach * cos(azimuth) - across * sin(azimuth)
    const depth = reach * sin(azimuth) + across * cos(azimuth)
    const y = -(height * cos(bloom.tilt) + depth * sin(bloom.tilt))
    return [
      bloom.center[0] + x * cos(bloom.roll) - y * sin(bloom.roll),
      bloom.center[1] + x * sin(bloom.roll) + y * cos(bloom.roll),
    ]
  }

  const lean = elevation + curl / 2
  const normal = [-sin(lean) * cos(azimuth), -sin(lean) * sin(azimuth), cos(lean)] as const
  const towardViewer = -normal[1] * cos(bloom.tilt) + normal[2] * sin(bloom.tilt)
  const face = towardViewer >= 0 ? 1 : -1
  const towardLight = (-0.52 * normal[0] - 0.34 * normal[1] + 0.78 * normal[2]) * face
  return { place, light: Math.max(0, towardLight) }
}

/** Half-widths along a petal: [how far along 0..1, half width 0..1]. */
export type PetalProfile = readonly (readonly [along: number, half: number])[]

/** Outline of a petal. `shift` slides it sideways, for highlights that sit off centre. */
export function petalPath(
  { place }: PlacedPetal,
  profile: PetalProfile,
  width: number,
  shift = 0,
): string {
  const edge = (side: number) =>
    profile.map(([along, half]) => place(along, half * width * side + shift))
  return closedPath([...edge(1), ...edge(-1).reverse()])
}

/** Petals nearest the viewer last, so they are painted on top. */
export function backToFront<T extends { azimuth: number }>(petals: readonly T[]): T[] {
  return [...petals].sort((a, b) => sin(b.azimuth) - sin(a.azimuth))
}
