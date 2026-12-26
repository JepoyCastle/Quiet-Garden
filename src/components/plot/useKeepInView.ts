import { useEffect, useEffectEvent } from 'react'
import type { RefObject } from 'react'

/** Room for the title above the plant and for its tag below, in pixels. The same as in zones.css. */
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
    const free = freePart(view, coveredBelow)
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
    const free = freePart(view, 0)
    const middle = (box.top + box.bottom) / 2
    const covered = getComputedStyle(slot).getPropertyValue('--covered')
    const farthest = view.scrollHeight - view.clientHeight - (parseFloat(covered) || 0)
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
function freePart(view: HTMLElement, coveredBelow: number) {
  const { top, bottom } = view.getBoundingClientRect()
  // Room for the signs and for a tag, which is what the keyboard keeps clear as well.
  const signs = parseFloat(getComputedStyle(view).scrollPaddingBottom) || BELOW
  return { top: top + ABOVE, bottom: bottom - Math.max(coveredBelow + BELOW, signs) }
}

function scrollBy(view: HTMLElement, top: number) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  view.scrollBy({ top, behavior: still ? 'instant' : 'smooth' })
}
