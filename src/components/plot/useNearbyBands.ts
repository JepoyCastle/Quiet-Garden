import { useEffect, useState } from 'react'
import type { RefObject } from 'react'
import type { ZoneLayout } from '../../lib/layouts/index.ts'

/** Bands are numbered from 0; -1 is the scene itself. */
export interface BandRange {
  first: number
  last: number
}

/** How far outside the window things are already painted, in window heights. */
const MARGIN = 0.75

/** Which bands are in or near the window, so a zone with hundreds of plants stays light. */
export function useNearbyBands(
  scroller: RefObject<HTMLElement | null>,
  land: RefObject<HTMLElement | null>,
  plot: ZoneLayout,
  bands: number,
): BandRange {
  const [range, setRange] = useState<BandRange>({ first: -1, last: 1 })

  useEffect(() => {
    const view = scroller.current
    if (!view) return
    const measure = () => {
      const frame = land.current?.querySelector('.garden-frame')?.getBoundingClientRect()
      if (!frame || frame.width === 0) return
      const unit = frame.width / plot.width
      const window = view.getBoundingClientRect()
      const bandAt = (y: number) =>
        Math.max(-1, Math.floor(((y - frame.top) / unit - plot.height) / plot.band.height))
      const margin = window.height * MARGIN
      const first = bandAt(window.top - margin)
      const last = Math.min(bands - 1, bandAt(window.bottom + margin))
      setRange((old) => (old.first === first && old.last === last ? old : { first, last }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(view)
    view.addEventListener('scroll', measure, { passive: true })
    return () => {
      observer.disconnect()
      view.removeEventListener('scroll', measure)
    }
  }, [scroller, land, plot, bands])

  return range
}
