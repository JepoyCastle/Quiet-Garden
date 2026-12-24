import { useEffect, useEffectEvent } from 'react'
import type { RefObject } from 'react'

/** Room for the title above the plant and for its tag below, in pixels. */
const ABOVE = 84
const BELOW = 26

/** Scrolls the garden just far enough to show a slot that is hidden, for instance by a sheet. */
export function useKeepInView(
  scroller: RefObject<HTMLElement | null>,
  slotIndex: number | null,
  coveredBelow: number,
) {
  useEffect(() => {
    const view = scroller.current
    const slot = slotIn(view, slotIndex)
    if (!view || !slot) return
    const box = slot.getBoundingClientRect()
    const free = freePart(view, slot, coveredBelow)
    const tooLow = box.bottom - free.bottom
    const tooHigh = free.top - box.top
    if (tooLow > 0) scrollBy(view, Math.min(tooLow, box.top - free.top + ABOVE - 8))
    else if (tooHigh > 0) scrollBy(view, -tooHigh)
  }, [scroller, slotIndex, coveredBelow])
}

/**
 * Brings the visitor to a plant: into the middle of the view if the garden reaches far enough, and
 * with the keyboard focus on it, so that the next Tab does not start at the first plant.
 */
export function useGoTo(
  scroller: RefObject<HTMLElement | null>,
  slotIndex: number | null,
  /** Goes there again when this changes, even if the slot is the same. */
  again: unknown,
  /** Tells which end of the window is the farthest from the plant. */
  onArrive: (freeEnd: 'top' | 'foot') => void,
) {
  const arrive = useEffectEvent(onArrive)
  useEffect(() => {
    const view = scroller.current
    const slot = slotIn(view, slotIndex)
    if (!view || !slot) return
    const box = slot.getBoundingClientRect()
    const free = freePart(view, slot, 0)
    const middle = (box.top + box.bottom) / 2
    const farthest = view.scrollHeight - view.clientHeight - pixels(slot, '--covered')
    const wanted = view.scrollTop + middle - (free.top + free.bottom) / 2
    const by = Math.max(0, Math.min(farthest, wanted)) - view.scrollTop
    scrollBy(view, by)
    slot.querySelector('button')?.focus({ preventScroll: true })
    arrive(middle - by > (free.top + free.bottom) / 2 + 1 ? 'top' : 'foot')
  }, [scroller, slotIndex, again])
}

function slotIn(view: HTMLElement | null, slotIndex: number | null): HTMLElement | null {
  return view?.querySelector<HTMLElement>(`[data-slot="${slotIndex}"]`) ?? null
}

/** The part of the window that neither the title nor the signs or a sheet lie over. */
function freePart(view: HTMLElement, slot: HTMLElement, coveredBelow: number) {
  const { top, bottom } = view.getBoundingClientRect()
  const barSpace = pixels(slot, '--bar-px')
  return { top: top + ABOVE, bottom: bottom - Math.max(coveredBelow, barSpace) - BELOW }
}

/** These are set on the land inside the scroller, so they have to be asked for from within. */
function pixels(slot: HTMLElement, name: '--bar-px' | '--covered'): number {
  return parseFloat(getComputedStyle(slot).getPropertyValue(name)) || 0
}

function scrollBy(view: HTMLElement, top: number) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  view.scrollBy({ top, behavior: still ? 'instant' : 'smooth' })
}
