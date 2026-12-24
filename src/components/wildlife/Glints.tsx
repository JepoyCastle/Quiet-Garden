import { useCallback, useRef } from 'react'
import type { Point } from '../../lib/layouts/index.ts'
import { closedPath, seededRandom } from '../ground/shapes.ts'
import { placeInWater } from './basin.ts'
import type { Basin } from './basin.ts'
import { Scattered } from './Scattered.tsx'
import { units, visibleArea } from './view.ts'
import type { Sheet } from './view.ts'

/** Dabs of light on the water: one long brush stroke and a short one beside it. */
const STROKES = [
  [
    [[-48, 1], [-20, -3.4], [16, -3], [47, 0.6], [18, 3], [-18, 3.4]],
    [[-14, 9.4], [8, 7.6], [30, 9.6], [8, 11.6]],
  ],
  [
    [[-46, -1], [-14, -3.6], [22, -2.4], [46, 1.4], [14, 3.4], [-22, 2.6]],
    [[-34, 9], [-14, 7.4], [8, 9.4], [-14, 11.4]],
  ],
  [
    [[-44, 0.6], [-8, -3], [26, -3.4], [48, -0.6], [18, 3.2], [-14, 3.4]],
    [[6, -10], [20, -11.6], [40, -9.8], [22, -8]],
  ],
] as const satisfies readonly (readonly (readonly Point[])[])[]

const DABS = STROKES.map((strokes) => strokes.map((stroke) => closedPath(stroke)).join(''))

interface GlintsProps {
  sheet: Sheet
  basin: Basin
  count: number
  /** Half the length of the longest stroke, and the room it needs above and below it. */
  half: number
  clear: number
  /** Brighter, for the pale water in jars and pipes. */
  behindGlass?: boolean
}

/** A slow shimmer: light that slides a little way over the water and goes out again. */
export function Glints({ sheet, basin, count, half, clear, behindGlass }: GlintsProps) {
  const { root, plot } = sheet
  const random = useRef(seededRandom(38))
  const place = useCallback(
    (glint: HTMLElement) => {
      const window = visibleArea({ root, plot })
      const at = window && placeInWater(basin, window, clear, random.current)
      if (!at) return false
      glint.style.left = units(at[0])
      glint.style.top = units(at[1])
      glint.style.width = units(half * (1.3 + random.current() * 0.7))
      return true
    },
    [root, plot, basin, clear, half],
  )
  return (
    <Scattered
      className={behindGlass ? 'glint glint-bright' : 'glint'}
      count={count}
      seconds={9}
      place={place}
    >
      {(index) => (
        <svg viewBox="-50 -13 100 26">
          <path d={DABS[index % DABS.length]} />
        </svg>
      )}
    </Scattered>
  )
}
