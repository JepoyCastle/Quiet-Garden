import { useCallback, useRef } from 'react'
import type { Water } from '../../lib/layouts/index.ts'
import { seededRandom } from '../ground/shapes.ts'
import { boundsOf, overlap } from './basin.ts'
import { Scattered } from './Scattered.tsx'
import { units, visibleArea } from './view.ts'
import type { Sheet } from './view.ts'

const COUNT = 16

interface BubblesProps {
  sheet: Sheet
  glass: readonly Water[]
}

/** Small bubbles that let go of the floor of a jar or a pipe and rise to the water line. */
export function Bubbles({ sheet, glass }: BubblesProps) {
  const { root, plot } = sheet
  const random = useRef(seededRandom(93))
  const place = useCallback(
    (bubble: HTMLElement) => {
      const window = visibleArea({ root, plot })
      if (!window) return false
      const near = glass.map(({ outline }) => boundsOf(outline)).filter((box) => overlap(box, window))
      const jar = near[Math.floor(random.current() * near.length)]
      if (!jar) return false
      const size = Math.min((jar.right - jar.left) * 0.62, 6.5 + random.current() * 5.5)
      const room = (jar.right - jar.left) / 2 - size / 2 - 1.5
      const x = (jar.left + jar.right) / 2 + (random.current() * 2 - 1) * Math.max(0, room)
      bubble.style.left = units(x)
      bubble.style.top = units(jar.bottom - size)
      bubble.style.width = units(size)
      bubble.style.setProperty('--rise', units(jar.top - jar.bottom + size * 1.5))
      return true
    },
    [root, plot, glass],
  )
  return (
    <Scattered className="bubble" count={COUNT} seconds={5} place={place}>
      {() => (
        <svg viewBox="0 0 20 20">
          <path d="M10 1C15.4 0.8 19.2 4.8 19 10.2C18.8 15.4 15 19.2 9.8 19C4.6 18.8 0.8 15 1 9.8C1.2 4.8 5 1.2 10 1Z" className="bubble-skin" />
          <path d="M5.2 8.6C5.8 6 7.6 4.6 10 4.4C8.6 5.8 7 7.2 5.2 8.6Z" fill="#fbfdf6" />
        </svg>
      )}
    </Scattered>
  )
}
