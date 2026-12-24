import { useCallback, useEffect, useRef } from 'react'
import type { Point } from '../../lib/layouts/index.ts'
import { seededRandom } from '../ground/shapes.ts'
import { isWater, placeInWater } from './basin.ts'
import type { Basin } from './basin.ts'
import { RING_BOX, ringPath } from './rings.ts'
import { Scattered } from './Scattered.tsx'
import type { Taps } from './taps.ts'
import { units, visibleArea } from './view.ts'
import type { Sheet } from './view.ts'

const DROPS = [11, 23, 37].map((seed) => ringPath(seed, 1, 6.4) + ringPath(seed + 1, 0.56, 5))
const RINGS = [5, 6, 7].map((seed) => ringPath(seed, 1, 5.4))

function Ring({ d }: { d: string | undefined }) {
  return (
    <svg viewBox={RING_BOX}>
      <path d={d} fillRule="evenodd" />
    </svg>
  )
}

/** Half the width a ring around this place can have before it runs up the bank. */
function roomAround(basin: Basin, [x, y]: Point, most: number): number {
  const least = 16
  for (let half = most; half > least; half *= 0.86) {
    const fits = Array.from({ length: 10 }, (_, corner) => (corner / 10) * Math.PI * 2).every(
      (angle) => isWater(basin, [x + Math.cos(angle) * half, y + Math.sin(angle) * half * 0.56]),
    )
    if (fits) return half
  }
  return least
}

function lay(ring: HTMLElement, [x, y]: Point, half: number) {
  ring.style.left = units(x)
  ring.style.top = units(y)
  ring.style.width = units(half * 2)
}

interface RipplesProps {
  sheet: Sheet
  basin: Basin
  raining: boolean
}

/** A slow ring here and there, as if something small had touched the water; many in the rain. */
export function Ripples({ sheet, basin, raining }: RipplesProps) {
  const { root, plot } = sheet
  const random = useRef(seededRandom(71))
  const placeRing = useCallback(
    (ring: HTMLElement, clear: number, sizes: readonly [number, number]) => {
      const window = visibleArea({ root, plot })
      const at = window && placeInWater(basin, window, clear, random.current)
      if (!at) return false
      const half = sizes[0] + random.current() * (sizes[1] - sizes[0])
      lay(ring, at, roomAround(basin, at, half))
      return true
    },
    [root, plot, basin],
  )
  const placeSlow = useCallback((ring: HTMLElement) => placeRing(ring, 26, [42, 66]), [placeRing])
  const placeDrop = useCallback((ring: HTMLElement) => placeRing(ring, 14, [24, 44]), [placeRing])

  const { left, top, right, bottom } = basin.bounds
  const drops = Math.round(Math.min(14, Math.max(6, ((right - left) * (bottom - top)) / 7000)))
  return (
    <>
      <div className="wild-group" data-out={!raining}>
        <Scattered className="ripple ripple-slow" count={3} seconds={13} place={placeSlow}>
          {(index) => <Ring d={DROPS[index % DROPS.length]} />}
        </Scattered>
      </div>
      <div className="wild-group" data-out={raining}>
        <Scattered className="ripple ripple-rain" count={drops} seconds={3.6} place={placeDrop}>
          {(index) => <Ring d={DROPS[index % DROPS.length]} />}
        </Scattered>
      </div>
    </>
  )
}

/** Taps in a row that can still be seen side by side. */
const TAPS = 4
const TAP_HALF = 96

interface TapRingsProps {
  basin: Basin
  taps: Taps
  still: boolean
}

/** Rings that open where someone touches the water. */
export function TapRings({ basin, taps, still }: TapRingsProps) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let turn = 0
    return taps.listen((at) => {
      const spot = root.current?.children[turn % TAPS] as HTMLElement | undefined
      turn += 1
      if (!spot) return
      lay(spot, at, roomAround(basin, at, TAP_HALF))
      Array.from(spot.children).forEach((ring, index) => open(ring, index, still))
    })
  }, [taps, basin, still])

  return (
    <div ref={root} className="contents">
      {Array.from({ length: TAPS }, (_, tap) => (
        <span key={tap} className="ripple">
          {RINGS.map((d) => (
            <span key={d} className="ripple-tap">
              <Ring d={d} />
            </span>
          ))}
        </span>
      ))}
    </div>
  )
}

/** The rings follow each other outward; for those who want no movement they only fade. */
function open(ring: Element, index: number, still: boolean) {
  ring.getAnimations().forEach((animation) => animation.cancel())
  const size = 1 - index * 0.28
  if (still) {
    const transform = `scale(${size * 0.8})`
    ring.animate(
      [
        { transform, opacity: 0 },
        { transform, opacity: 0.7, offset: 0.3 },
        { transform, opacity: 0 },
      ],
      { duration: 1800, easing: 'ease-in-out' },
    )
    return
  }
  ring.animate(
    [
      { transform: 'scale(0.05)', opacity: 0.9 },
      { transform: `scale(${size * 0.62})`, opacity: 0.8, offset: 0.42 },
      { transform: `scale(${size})`, opacity: 0 },
    ],
    { duration: 3400 - index * 250, delay: index * 320, easing: 'cubic-bezier(0.2, 0.6, 0.45, 1)' },
  )
}
