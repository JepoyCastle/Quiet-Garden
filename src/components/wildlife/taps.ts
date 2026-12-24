import { useEffect, useState } from 'react'
import type { RefObject } from 'react'
import type { Point } from '../../lib/layouts/index.ts'
import { isWater } from './basin.ts'
import type { Basin } from './basin.ts'
import { toScene } from './view.ts'
import type { Sheet } from './view.ts'

/** Passes a tap on the water on to whoever lives there, without a render. */
export interface Taps {
  listen: (listener: (at: Point) => void) => () => void
}

/** Taps on open water, as long as they were not meant for a plant or an empty place. */
export function useWaterTaps(
  land: RefObject<HTMLElement | null>,
  { root, plot }: Sheet,
  basin: Basin,
  onWaterTouched: () => void,
): Taps {
  const [listeners] = useState(() => new Set<(at: Point) => void>())
  const [taps] = useState<Taps>(() => ({
    listen: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }))

  useEffect(() => {
    const garden = land.current
    if (!garden || basin.outlines.length === 0) return
    const tapped = (event: MouseEvent) => {
      if ((event.target as Element).closest('button, a, input, label')) return
      const at = toScene({ root, plot }, event.clientX, event.clientY)
      if (!at || !isWater(basin, at)) return
      listeners.forEach((listener) => listener(at))
      onWaterTouched()
    }
    garden.addEventListener('click', tapped, { passive: true })
    return () => garden.removeEventListener('click', tapped)
  }, [land, root, plot, basin, listeners, onWaterTouched])

  return taps
}
