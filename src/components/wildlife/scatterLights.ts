import type { CSSProperties } from 'react'
import { between, seededRandom } from '../ground/shapes.ts'

type Range = readonly [from: number, to: number]

/** Small lights spread over the window. Each goes round on its own two rhythms, across and up. */
export function scatterLights(
  seed: number,
  count: number,
  size: Range,
  reach: Range,
  seconds: Range,
): CSSProperties[] {
  const random = seededRandom(seed)
  return Array.from({ length: count }, (_, index) => {
    const [across, down] = [between(random, ...seconds), between(random, ...seconds)]
    return {
      left: `${(((index + random()) / count) * 96 + 2).toFixed(1)}%`,
      // The golden ratio keeps neighbours at different heights.
      top: `${(14 + ((index * 0.618 + random() * 0.12) % 1) * 74).toFixed(1)}%`,
      '--size': `${between(random, ...size).toFixed(1)}px`,
      '--reach-x': `${between(random, ...reach).toFixed(0)}px`,
      '--reach-y': `${between(random, ...reach).toFixed(0)}px`,
      '--across': `${across.toFixed(1)}s`,
      '--down': `${down.toFixed(1)}s`,
      '--blink': `${between(random, 4, 7.5).toFixed(1)}s`,
      '--head': `${(-random() * 40).toFixed(1)}s`,
    } as CSSProperties
  })
}
