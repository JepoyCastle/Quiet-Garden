import type { Point, Water, ZoneLayouts } from './types.ts'

/** How the water stands on a shelf, measured from the feet of the jars. */
export const RACK = {
  /** Troughs along the back of the shelf: their water line and their floor. */
  trough: { top: -50, bottom: -18 },
  /** The glass reservoir on the pipe: its water line, its floor and half its width. */
  reservoir: { top: -78, bottom: -6, half: 31 },
  /** The upright pipe under a shelf. This much of it is there even where the rack ends. */
  pipe: { top: 26, bottom: 128, half: 6 },
} as const

/** Where the pipe climbs, and the two troughs it feeds. The rack in zones/hydroponics/ is drawn to these. */
export const PLUMBING = {
  wide: { pipeX: 800, troughs: [[36, 752], [848, 1564]] },
  tall: { pipeX: 300, troughs: [[34, 252], [348, 866]] },
} as const

const box = (left: number, top: number, right: number, bottom: number): readonly Point[] => [
  [left, top], [right, top], [right, bottom], [left, bottom],
]

/** All the glass with water in it that belongs to the shelves at these heights. */
function waterOn(layout: 'wide' | 'tall', shelves: readonly number[]): Water[] {
  const { pipeX, troughs } = PLUMBING[layout]
  const { trough, reservoir, pipe } = RACK
  return shelves.flatMap((y): Water[] => [
    ...troughs.map(([left, right]): Water => ({
      kind: 'glass',
      outline: box(left, y + trough.top, right, y + trough.bottom),
    })),
    {
      kind: 'glass',
      outline: box(pipeX - reservoir.half, y + reservoir.top, pipeX + reservoir.half, y + reservoir.bottom),
    },
    { kind: 'glass', outline: box(pipeX - pipe.half, y + pipe.top, pipeX + pipe.half, y + pipe.bottom) },
  ])
}

/** A kitchen rack: one row of jars to a shelf, and a band adds shelves in the same rhythm. */
export const HYDROPONICS_LAYOUTS: ZoneLayouts = {
  wide: {
    width: 1600,
    height: 1000,
    slots: [
      [130, 505], [390, 505], [650, 505], [950, 505], [1210, 505], [1470, 505],
      [130, 805], [390, 805], [650, 805], [950, 805], [1210, 805], [1470, 805],
    ],
    plantWidth: { back: 228, front: 228 },
    water: waterOn('wide', [505, 805]),
    band: {
      height: 300,
      slots: [[130, 105], [390, 105], [650, 105], [950, 105], [1210, 105], [1470, 105]],
      water: waterOn('wide', [105]),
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
    water: waterOn('tall', [480, 800, 1120, 1440]),
    band: {
      height: 640,
      slots: [[150, 160], [450, 160], [750, 160], [150, 480], [450, 480], [750, 480]],
      water: waterOn('tall', [160, 480]),
    },
  },
}
