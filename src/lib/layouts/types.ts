import type { ZoneId } from '../types.ts'

/** Scenes are measured in their own units; the page scales them to fit the window. */
export type Point = readonly [x: number, y: number]

/** `wide` is used when the window is landscape, `tall` when it is portrait. */
export type PlotLayout = 'wide' | 'tall'

/** A patch of water. Open water answers to touch, bubbles rise behind glass. */
export interface Water {
  outline: readonly Point[]
  kind: 'open' | 'glass'
}

export interface ZoneLayout {
  width: number
  height: number
  /** Where the foot of each plant stands, in reading order (also the keyboard's order). */
  slots: readonly Point[]
  /** Width of a plant farthest away and nearest by. Plants are 1.2 times as tall as wide. */
  plantWidth: { back: number; front: number }
  water?: readonly Water[]
  /** One more strip of garden, repeated below the scene as the zone fills up. */
  band: {
    height: number
    /** Measured from the top of the band. */
    slots: readonly Point[]
    water?: readonly Water[]
  }
}

export type ZoneLayouts = Record<PlotLayout, ZoneLayout>
export type LayoutsByZone = Record<ZoneId, ZoneLayouts>
