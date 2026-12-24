import { SLOTS_PER_BAND } from '../slots.ts'
import { HYDROPONICS_LAYOUTS } from './hydroponics.ts'
import { LAWN_LAYOUTS } from './lawn.ts'
import { ORCHARD_LAYOUTS } from './orchard.ts'
import { PERGOLA_LAYOUTS } from './pergola.ts'
import { POND_LAYOUTS } from './pond.ts'
import type { LayoutsByZone, Point, Water, ZoneLayout } from './types.ts'

export type { PlotLayout, Point, Water, ZoneLayout, ZoneLayouts } from './types.ts'

export const LAYOUTS: LayoutsByZone = {
  lawn: LAWN_LAYOUTS,
  pond: POND_LAYOUTS,
  pergola: PERGOLA_LAYOUTS,
  hydroponics: HYDROPONICS_LAYOUTS,
  orchard: ORCHARD_LAYOUTS,
}

/** Depends on nothing but the slot's number, so a plant stands in the same place every visit. */
export function slotPosition(plot: ZoneLayout, slotIndex: number): Point {
  const inScene = plot.slots[slotIndex]
  if (inScene) return inScene
  const beyond = slotIndex - plot.slots.length
  const [x, y] = plot.band.slots[beyond % SLOTS_PER_BAND] ?? [0, 0]
  return [x, plot.height + Math.floor(beyond / SLOTS_PER_BAND) * plot.band.height + y]
}

/** Which extra band a slot is in, or -1 for the scene itself. */
export function bandOf(plot: ZoneLayout, slotIndex: number): number {
  return Math.max(-1, Math.floor((slotIndex - plot.slots.length) / SLOTS_PER_BAND))
}

export function landHeight(plot: ZoneLayout, bands: number): number {
  return plot.height + bands * plot.band.height
}

/** Things at the back are a little smaller. */
export function plantWidthAt({ height, plantWidth }: ZoneLayout, y: number): number {
  const nearness = Math.min(1, Math.max(0, (y / height - 0.22) / 0.78))
  return plantWidth.back + (plantWidth.front - plantWidth.back) * nearness
}

/** All the water in a zone, with every band's share moved to where that band lies. */
export function waterIn(plot: ZoneLayout, bands: number): Water[] {
  const water = [...(plot.water ?? [])]
  for (let band = 0; band < bands; band += 1) {
    const top = plot.height + band * plot.band.height
    for (const { outline, kind } of plot.band.water ?? []) {
      water.push({ kind, outline: outline.map(([x, y]) => [x, y + top]) })
    }
  }
  return water
}
