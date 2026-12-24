import { useCallback, useRef } from 'react'
import type { RefObject } from 'react'
import type { TimeOfDay } from '../../lib/timeOfDay.ts'
import './Lights.css'
import { scatterLights } from './scatterLights.ts'
import { usePointerNearby } from './view.ts'

const POLLEN = scatterLights(9, 14, [4, 7], [20, 60], [9, 16])
const FIREFLIES = scatterLights(27, 15, [17, 27], [24, 70], [7, 13])

/** Pollen in the daytime. */
export function Pollen({ out }: { out: boolean }) {
  return (
    <div className="wild-group pollen" data-out={out}>
      {POLLEN.map((style, index) => (
        <i key={index} className="light" style={style} />
      ))}
    </div>
  )
}

/** A pointer this near, in pixels, sends a firefly off, and how long it stays away. */
const SHY = 64
const AWAY_MS = 2600

interface FirefliesProps {
  timeOfDay: TimeOfDay
  out: boolean
  land: RefObject<HTMLElement | null>
  still: boolean
}

/** Fireflies: a few at golden hour, the rest of them at night. */
export function Fireflies({ timeOfDay, out, land, still }: FirefliesProps) {
  const layer = useRef<HTMLDivElement>(null)
  const look = useCallback((x: number, y: number) => {
    for (const fly of layer.current?.children ?? []) {
      if (!(fly instanceof HTMLElement) || fly.dataset.away) continue
      const light = fly.firstElementChild?.getBoundingClientRect()
      if (!light || light.width === 0) continue
      const [dx, dy] = [light.x + light.width / 2 - x, light.y + light.height / 2 - y]
      const distance = Math.hypot(dx, dy)
      if (distance > SHY) continue
      const push = 70 / Math.max(distance, 8)
      fly.style.transform = `translate(${(dx * push).toFixed(0)}px, ${(dy * push * 0.6 - 44).toFixed(0)}px)`
      fly.dataset.away = 'true'
      window.setTimeout(() => {
        fly.style.transform = ''
        delete fly.dataset.away
      }, AWAY_MS)
    }
  }, [])
  usePointerNearby(land, out && !still, look)

  return (
    <div ref={layer} className="wild-group fireflies" data-time={timeOfDay} data-out={out}>
      {FIREFLIES.map((style, index) => (
        <span key={index} className="firefly" style={{ left: style.left, top: style.top }}>
          <i className="light" style={{ ...style, left: 0, top: 0 }} />
        </span>
      ))}
    </div>
  )
}
