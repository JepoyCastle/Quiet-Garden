import type { ComponentType } from 'react'
import type { PlotLayout } from '../../lib/layouts/index.ts'

export interface GroundProps {
  layout: PlotLayout
  /** More garden follows below, so the front edge should run on instead of ending. */
  extended: boolean
}

export interface BandProps {
  layout: PlotLayout
  /** 0 for the first strip under the scene. Use it as a seed so no two strips look the same. */
  index: number
  /** Nothing follows below this one. */
  last: boolean
}

/** What one zone looks like. All of it stays still: whatever moves belongs in ZoneWildlife. */
export interface ZoneScene {
  /** CSS colour of the ground wherever the drawing does not reach. */
  backdrop: string
  /** The scene, as SVG content in the units of its ZoneLayout. May spill far past its frame. */
  Ground: ComponentType<GroundProps>
  /** One more strip of the same garden, with y = 0 at its top edge. */
  Band: ComponentType<BandProps>
  /** The same two parts once more, for what the creatures in the water should pass under. */
  afloat?: { Ground: ComponentType<GroundProps>; Band: ComponentType<BandProps> }
  /** An empty place, as SVG content on a 150 x 120 sheet; the plant's foot will be at (75, 70). */
  Marker: ComponentType<{ number: number }>
}
