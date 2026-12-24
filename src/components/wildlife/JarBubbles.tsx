import type { CSSProperties } from 'react'
import './JarBubbles.css'

/** Either side of the roots, on the 200 x 240 sheet of the plant. */
const BUBBLES = [
  { x: 57, r: 2.6, seconds: 6.4 },
  { x: 143, r: 2.1, seconds: 8.3 },
]

/** Bubbles that rise through the water of a net-cup jar. `slot` sets its own rhythm. */
export function JarBubbles({ slot }: { slot: number }) {
  return (
    <svg viewBox="0 0 200 240" className="jar-bubbles absolute inset-0 size-full" aria-hidden="true">
      {BUBBLES.map(({ x, r, seconds }, index) => (
        <circle
          key={x}
          cx={x + ((slot * 7) % 5) - 2}
          cy={228}
          r={r}
          style={
            {
              '--round': `${seconds}s`,
              '--head': `${-((slot * 2.6 + index * 3.1) % seconds)}s`,
            } as CSSProperties
          }
        />
      ))}
    </svg>
  )
}
