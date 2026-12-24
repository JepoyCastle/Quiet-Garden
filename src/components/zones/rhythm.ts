import type { ZoneLayout } from '../../lib/layouts/index.ts'

const distinct = (values: readonly number[]) => [...new Set(values)]

/** Rows and columns as the layout has them, so the shelves cannot drift away from the pots. */
export function rhythmOf({ width, height, slots, band }: ZoneLayout) {
  const rows = distinct(slots.map(([, y]) => y))
  return {
    width,
    height,
    columns: distinct(slots.map(([x]) => x)),
    rows,
    /** From one shelf to the next. */
    rise: (rows[1] ?? 0) - (rows[0] ?? 0),
    bandHeight: band.height,
    bandRows: distinct(band.slots.map(([, y]) => y)),
  }
}
