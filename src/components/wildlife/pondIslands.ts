import type { PlotLayout } from '../../lib/layouts/index.ts'
import { POND_COMPOSITIONS } from '../zones/pond/compositions.ts'
import type { Island } from './basin.ts'

/**
 * What stands in the big pond and is part of its painting. The koi are drawn over the painting, so
 * they go around these; they do glide under everything that floats.
 */
export function pondIslands(layout: PlotLayout): Island[] {
  const { rocks, inFront } = POND_COMPOSITIONS[layout]
  return [
    ...rocks.map(([at, across]) => ({ at, reach: across })),
    ...inFront.map(({ at, reach }) => ({ at, reach })),
  ]
}
