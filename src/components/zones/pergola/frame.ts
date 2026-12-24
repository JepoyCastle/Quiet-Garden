import { PERGOLA_LAYOUTS } from '../../../lib/layouts/pergola.ts'
import type { PlotLayout, Point } from '../../../lib/layouts/index.ts'
import { rhythmOf } from '../rhythm.ts'

/** Measured from the feet of the pots on a plank. */
export const PLANK = { back: -15, edge: 5, bottom: 24 } as const
/** Top and bottom of the beam over the first row, measured from the feet of that row. */
export const BEAM = { top: -314, bottom: -277 } as const
/** Where the floor begins, below the last plank. */
export const FLOOR = 100
export const POST_HALF = 17

interface Frame {
  posts: readonly number[]
  /** Left and right end of every plank in a row. */
  planks: readonly (readonly [left: number, right: number])[]
  /** Between the pots, where a rope does not cross a flower. */
  ropes: readonly number[]
  /** Upright and lying slats of the trellis: the gaps between them. */
  mesh: Point
}

export const FRAMES: Record<PlotLayout, Frame> = {
  wide: {
    posts: [4, 800, 1596],
    planks: [[27, 775], [825, 1573]],
    ropes: [260, 520, 1080, 1340],
    mesh: [86.7, 100],
  },
  tall: { posts: [4, 896], planks: [[27, 873]], ropes: [300, 600], mesh: [100, 106.7] },
}

export const rowsOf = (layout: PlotLayout) => rhythmOf(PERGOLA_LAYOUTS[layout])
