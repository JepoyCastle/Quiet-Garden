import { closedPath, seededRandom } from '../ground/shapes.ts'
import type { Point } from '../ground/shapes.ts'

/** Rings are drawn on a sheet this big, seen at the same slant as the pond itself. */
export const RING_BOX = '-100 -56 200 112'
const [ACROSS, DOWN] = [96, 52]

/** One ripple as a brush would paint it: not quite round, and thicker on one side. */
export function ringPath(seed: number, size: number, thickness: number): string {
  const random = seededRandom(seed)
  const corners = 14
  const turn = random() * Math.PI
  const rims = Array.from({ length: corners }, (_, corner) => {
    const angle = (corner / corners) * Math.PI * 2
    const reach = size * (1 + (random() - 0.5) * 0.035)
    const width = thickness * (0.62 + 0.5 * Math.cos(angle - turn) + random() * 0.12)
    const at = (r: number): Point => [Math.cos(angle) * ACROSS * r, Math.sin(angle) * DOWN * r]
    return { outer: at(reach), inner: at(reach - Math.max(0.12, width) / ACROSS) }
  })
  return closedPath(rims.map(({ outer }) => outer)) + closedPath(rims.map(({ inner }) => inner).reverse())
}
