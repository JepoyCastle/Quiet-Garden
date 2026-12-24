import { useCallback, useRef } from 'react'
import { seededRandom } from '../ground/shapes.ts'
import './Leaves.css'
import { Scattered } from './Scattered.tsx'
import { units, visibleArea } from './view.ts'
import type { Sheet } from './view.ts'

const COUNT = 7

/** Petals of the cherry and small leaves, on a 24 x 24 sheet. */
const PIECES = [
  { d: 'M12 3C17 4.6 20 9.4 18.6 14.4C17.4 18.6 14.4 20.4 12.4 21.4L12 18.6L10.4 21C7.4 19.6 5 16.4 5.2 12C5.4 7.6 8.2 4.2 12 3Z', fill: '#e8c3cc', shade: '#d3a2b0' },
  { d: 'M4 19.6C4 11.6 9 4.8 20 4C20.4 13.6 14.4 20.4 4 19.6Z', fill: '#9db079', shade: '#7b9160' },
  { d: 'M12 4C16.6 5.4 19.4 9.6 18.4 14.4C17.6 18 15 20 12.6 20.8L11.8 18.4L10.2 20.4C7.2 18.8 5.4 15.6 5.8 11.6C6.2 8 8.6 5.2 12 4Z', fill: '#f0d8d6', shade: '#d9b3b7' },
  { d: 'M4 18.8C5 11 10.6 5.4 20.4 5.2C20 14.2 13.4 20.2 4 18.8Z', fill: '#d3ad60', shade: '#ad863f' },
] as const

/** Now and then a petal or a leaf comes loose and drifts down to the grass. */
export function Leaves({ sheet }: { sheet: Sheet }) {
  const { root, plot } = sheet
  const random = useRef(seededRandom(612))
  const place = useCallback(
    (leaf: HTMLElement) => {
      const window = visibleArea({ root, plot })
      if (!window) return false
      const [wide, high] = [window.right - window.left, window.bottom - window.top]
      const next = random.current
      leaf.style.left = units(window.left + wide * (0.02 + next() * 0.74))
      leaf.style.top = units(window.top + high * (0.14 + next() * 0.26))
      leaf.style.setProperty('--across', units(130 + next() * 170))
      leaf.style.setProperty('--down', units(high * (0.3 + next() * 0.22)))
      return true
    },
    [root, plot],
  )
  return (
    <Scattered className="falling" count={COUNT} seconds={34} place={place}>
      {(index) => {
        const { d, fill, shade } = PIECES[index % PIECES.length] ?? PIECES[0]
        return (
          <svg viewBox="0 0 24 24" className="falling-piece">
            <path d={d} fill={fill} />
            <path d="M12 6.5C12.8 10.4 12.8 14.6 12 18.4C11.2 14.6 11.2 10.4 12 6.5Z" fill={shade} transform={index % 2 ? 'rotate(44 12 12)' : undefined} />
          </svg>
        )
      }}
    </Scattered>
  )
}
