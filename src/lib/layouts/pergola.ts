import type { ZoneLayouts } from './types.ts'

/**
 * Hanging shelves, one row of pots to a plank. Orchid baskets hang from the plank above their own
 * row, so the rows are exactly as far apart as a basket on its cords is tall. A band carries on in
 * the same rhythm. The planks, ropes and posts are drawn to these numbers by zones/pergola/.
 */
export const PERGOLA_LAYOUTS: ZoneLayouts = {
  wide: {
    width: 1600,
    height: 1000,
    slots: [
      [130, 505], [390, 505], [650, 505], [950, 505], [1210, 505], [1470, 505],
      [130, 805], [390, 805], [650, 805], [950, 805], [1210, 805], [1470, 805],
    ],
    plantWidth: { back: 228, front: 228 },
    band: {
      height: 300,
      slots: [[130, 105], [390, 105], [650, 105], [950, 105], [1210, 105], [1470, 105]],
    },
  },
  tall: {
    width: 900,
    height: 1600,
    slots: [
      [150, 480], [450, 480], [750, 480], [150, 800], [450, 800], [750, 800],
      [150, 1120], [450, 1120], [750, 1120], [150, 1440], [450, 1440], [750, 1440],
    ],
    plantWidth: { back: 244, front: 244 },
    band: {
      height: 640,
      slots: [[150, 160], [450, 160], [750, 160], [150, 480], [450, 480], [750, 480]],
    },
  },
}
