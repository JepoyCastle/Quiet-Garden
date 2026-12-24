import { useEffect } from 'react'
import type { RefObject } from 'react'
import type { Point, ZoneLayout } from '../../lib/layouts/index.ts'
import type { Area } from '../ground/shapes.ts'

/** A layer that lies exactly over the scene, and the measures it is drawn in. */
export interface Sheet {
  root: RefObject<HTMLElement | null>
  plot: ZoneLayout
}

export const units = (length: number) => `calc(var(--u) * ${length.toFixed(1)})`

/** A place in the window, in scene units. */
export function toScene({ root, plot }: Sheet, clientX: number, clientY: number): Point | null {
  const box = root.current?.getBoundingClientRect()
  if (!box || box.width === 0) return null
  const unit = box.width / plot.width
  return [(clientX - box.left) / unit, (clientY - box.top) / unit]
}

/** The part of the scene that is in the window right now. */
export function visibleArea(sheet: Sheet): Area | null {
  const from = toScene(sheet, 0, 0)
  const to = toScene(sheet, window.innerWidth, window.innerHeight)
  return from && to && { left: from[0], top: from[1], right: to[0], bottom: to[1] }
}

export function isWithin({ left, top, right, bottom }: Area, [x, y]: Point, margin: number): boolean {
  return x > left - margin && x < right + margin && y > top - margin && y < bottom + margin
}

/** How often a moving pointer is looked at, in milliseconds. */
const GLANCE = 120

/** Tells where the pointer is, now and then while it moves and at once when it touches down. */
export function usePointerNearby(
  land: RefObject<HTMLElement | null>,
  active: boolean,
  onPointer: (clientX: number, clientY: number) => void,
) {
  useEffect(() => {
    const garden = land.current
    if (!garden || !active) return
    let last = 0
    const look = (event: PointerEvent) => {
      if (event.type === 'pointermove' && event.timeStamp - last < GLANCE) return
      last = event.timeStamp
      onPointer(event.clientX, event.clientY)
    }
    garden.addEventListener('pointermove', look, { passive: true })
    garden.addEventListener('pointerdown', look, { passive: true })
    return () => {
      garden.removeEventListener('pointermove', look)
      garden.removeEventListener('pointerdown', look)
    }
  }, [land, active, onPointer])
}

/** Calls back once the garden has come to rest after scrolling. */
export function onScrollSettled(land: HTMLElement | null, callback: () => void): () => void {
  const scroller = land?.parentElement
  if (!scroller) return () => {}
  let timer = 0
  const wait = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(callback, 250)
  }
  scroller.addEventListener('scroll', wait, { passive: true })
  return () => {
    window.clearTimeout(timer)
    scroller.removeEventListener('scroll', wait)
  }
}
