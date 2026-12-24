import type { PlotLayout } from '../../lib/layouts/index.ts'
import { FLOOR, RAIL, rowsOf, SHELF } from './hydroponics/frame.ts'
import { KitchenFloor, UnderTheRack } from './hydroponics/KitchenFloor.tsx'
import { NetCup } from './hydroponics/NetCup.tsx'
import { Rack, Rail } from './hydroponics/Rack.tsx'
import { THINGS } from './hydroponics/things.tsx'
import type { Hanging, Standing } from './hydroponics/things.tsx'
import { KITCHEN_TONES } from './hydroponics/tones.ts'
import { Wall, WallStrip } from './hydroponics/Wall.tsx'
import type { BandProps, GroundProps, ZoneScene } from './types.ts'

type Put<Thing> = readonly [thing: Thing, x: number]

/** Things live in the gaps between two jars: some on the shelf, some on a peg under it. */
interface Clutter {
  standing: readonly Put<Standing>[]
  hanging: readonly Put<Hanging>[]
}

const BARE: Clutter = { standing: [], hanging: [] }

/** `rail` hangs from the copper rail, the rest belongs to the shelves from top to bottom. */
const SCENE: Record<PlotLayout, { rail: Clutter['hanging']; rows: readonly Clutter[] }> = {
  wide: {
    rail: [['herbs', 260], ['scissors', 1340]],
    rows: [
      { standing: [['seeds', 520], ['spoons', 1080]], hanging: [['towel', 520], ['pan', 1080]] },
      { standing: [['bowls', 260], ['oil', 1340]], hanging: [] },
    ],
  },
  tall: {
    rail: [['herbs', 600]],
    rows: [
      { standing: [['spoons', 600]], hanging: [] },
      { standing: [], hanging: [['towel', 600]] },
      { standing: [['seeds', 600]], hanging: [] },
      { standing: [['oil', 600]], hanging: [] },
    ],
  },
}

/** What a new shelf brings along; each strip starts somewhere else in the list. */
const EXTRAS: Record<PlotLayout, readonly Clutter[]> = {
  wide: [
    { standing: [['cress', 520], ['seeds', 1080]], hanging: [['scissors', 260], ['herbs', 1340]] },
    { standing: [['oil', 260], ['bowls', 1340]], hanging: [['pan', 520], ['towel', 1080]] },
    { standing: [['spoons', 520], ['cress', 1340]], hanging: [['herbs', 260]] },
  ],
  tall: [
    { standing: [['cress', 600]], hanging: [] },
    { standing: [], hanging: [['scissors', 600]] },
    { standing: [['bowls', 600]], hanging: [] },
    { standing: [['seeds', 600]], hanging: [['pan', 600]] },
    { standing: [['oil', 600]], hanging: [] },
  ],
}

function Things({ rows, on, ends }: { rows: readonly number[]; on: readonly Clutter[]; ends: boolean }) {
  return on.map(({ standing, hanging }, index) => {
    const row = rows[index] ?? 0
    // Under the last shelf the floor is too near for anything to hang freely.
    const free = ends && index === on.length - 1 ? [] : hanging
    return [
      ...standing.map(([thing, x]) => <Placed key={`${x}-${row}`} thing={thing} x={x} y={row - 5} />),
      ...free.map(([thing, x]) => <Placed key={`${x}-${row}-below`} thing={thing} x={x} y={row + SHELF.bottom + 11} />),
    ]
  })
}

function Placed({ thing, x, y }: { thing: Standing | Hanging; x: number; y: number }) {
  const Thing = THINGS[thing]
  return (
    <g transform={`translate(${x} ${y}) scale(1.2)`}>
      <Thing />
    </g>
  )
}

/** A bright kitchen wall with a rack of jars. */
function Ground({ layout, extended }: GroundProps) {
  const { rows, height } = rowsOf(layout)
  const [first, last] = [rows[0] ?? 0, rows.at(-1) ?? 0]
  const { rail, rows: clutter } = SCENE[layout]
  return (
    <>
      <Wall layout={layout} />
      {!extended && <KitchenFloor layout={layout} y={last + FLOOR} />}
      <Rack layout={layout} seed={1} top={first + RAIL - 26} bottom={height} rows={rows} ends={!extended} />
      <Rail layout={layout} />
      {rail.map(([thing, x]) => (
        <Placed key={x} thing={thing} x={x} y={first + RAIL + 10} />
      ))}
      <Things rows={rows} on={clutter} ends={!extended} />
      {!extended && <UnderTheRack layout={layout} shelf={last} />}
    </>
  )
}

/** One more shelf (or two), or the last one and the floor. */
function Band({ layout, index, last }: BandProps) {
  const { bandRows, bandHeight } = rowsOf(layout)
  const extras = EXTRAS[layout]
  const on = bandRows.map((_, row) => extras[(index * bandRows.length + row) % extras.length] ?? BARE)
  const lowest = bandRows.at(-1) ?? 0
  return (
    <>
      <WallStrip layout={layout} index={index} />
      {last && <KitchenFloor layout={layout} y={lowest + FLOOR} />}
      {/* Starts a hair early, so that no light shows between two strips. */}
      <Rack layout={layout} seed={index + 2} top={-1} bottom={bandHeight} rows={bandRows} ends={last} />
      <Things rows={bandRows} on={on} ends={last} />
      {last && <UnderTheRack layout={layout} shelf={lowest} />}
    </>
  )
}

export const HYDROPONICS: ZoneScene = {
  backdrop: KITCHEN_TONES.tile.base,
  Ground,
  Band,
  Marker: NetCup,
}
