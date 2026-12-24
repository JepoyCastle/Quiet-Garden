import { HYDROPONICS_LAYOUTS } from '../../../lib/layouts/hydroponics.ts'
import type { PlotLayout } from '../../../lib/layouts/index.ts'
import { rhythmOf } from '../rhythm.ts'

/** Measured from the feet of the jars on a shelf. */
export const SHELF = { back: -20, edge: 6, bottom: 25 } as const
/** The copper rail over the first row, measured from the feet of that row. */
export const RAIL = -292
/** Where the wall meets the floor, below the last shelf. */
export const FLOOR = 112

export const rowsOf = (layout: PlotLayout) => rhythmOf(HYDROPONICS_LAYOUTS[layout])

/** Side of a tile. A whole number of them fits in a band, so the joints meet at every seam. */
export const tileSize = (layout: PlotLayout) => rowsOf(layout).rise / 4

/** A run of the rack between two heights. */
export interface Run {
  layout: PlotLayout
  seed: number
  top: number
  bottom: number
  /** The feet of the jars on every shelf in this run. */
  rows: readonly number[]
  /** The rack ends here and stands on the floor. */
  ends: boolean
}
