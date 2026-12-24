import { Beam } from './pergola/Beam.tsx'
import { Canopy, PostClimbers } from './pergola/Climbers.tsx'
import { EmptyRing } from './pergola/EmptyRing.tsx'
import { Floor, Footings } from './pergola/Floor.tsx'
import { BEAM, FLOOR, rowsOf } from './pergola/frame.ts'
import { GardenBehind, HedgeStrip } from './pergola/GardenBehind.tsx'
import { Dapple, Planks, Posts, Trellis } from './pergola/Shelves.tsx'
import type { Run } from './pergola/Shelves.tsx'
import { PERGOLA_TONES } from './pergola/tones.ts'
import type { BandProps, GroundProps, ZoneScene } from './types.ts'

/** Trellis, posts and hanging planks, and the floor under them where they end. */
function Rack(run: Run) {
  const floor = (run.rows.at(-1) ?? 0) + FLOOR
  return (
    <>
      <Trellis {...run} />
      <Dapple {...run} />
      {run.ends && <Floor layout={run.layout} y={floor} />}
      <Posts {...run} bottom={run.ends ? floor + 24 : run.bottom} />
      <Planks {...run} />
      <PostClimbers {...run} />
      {run.ends && <Footings layout={run.layout} y={floor} />}
    </>
  )
}

/** A weathered pergola in front of a hedge. */
function Ground({ layout, extended }: GroundProps) {
  const { rows, height } = rowsOf(layout)
  const top = (rows[0] ?? 0) + (BEAM.top + BEAM.bottom) / 2
  return (
    <>
      <GardenBehind layout={layout} />
      <Rack layout={layout} seed={1} top={top} bottom={height} rows={rows} ends={!extended} />
      <Beam layout={layout} />
      <Canopy layout={layout} />
    </>
  )
}

/** The rack goes on, one more row (or two) of planks. */
function Band({ layout, index, last }: BandProps) {
  const { bandRows, bandHeight } = rowsOf(layout)
  return (
    <>
      <HedgeStrip layout={layout} index={index} to={last ? (bandRows.at(-1) ?? 0) + FLOOR : bandHeight} />
      {/* Starts a hair early, so that no light shows between two strips. */}
      <Rack layout={layout} seed={index + 2} top={-1} bottom={bandHeight} rows={bandRows} ends={last} />
    </>
  )
}

export const PERGOLA: ZoneScene = {
  backdrop: PERGOLA_TONES.hedge.base,
  Ground,
  Band,
  Marker: EmptyRing,
}
