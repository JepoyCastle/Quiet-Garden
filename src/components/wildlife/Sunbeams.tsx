import type { CSSProperties } from 'react'
import type { TimeOfDay } from '../../lib/timeOfDay.ts'
import { scatterLights } from './scatterLights.ts'
import './Sunbeams.css'

/** Where each beam falls through the slats overhead, in percentages of the window. */
const BEAMS = [
  { left: 4, width: 9, length: 74, bright: 0.9, seconds: 19 },
  { left: 17, width: 4.5, length: 62, bright: 0.6, seconds: 14 },
  { left: 34, width: 11, length: 80, bright: 1, seconds: 23 },
  { left: 52, width: 5.5, length: 66, bright: 0.7, seconds: 16 },
  { left: 68, width: 10, length: 76, bright: 0.85, seconds: 21 },
  { left: 85, width: 6, length: 64, bright: 0.65, seconds: 17 },
]

const DUST = scatterLights(44, 16, [3, 5.5], [14, 46], [11, 19])

interface SunbeamsProps {
  timeOfDay: TimeOfDay
  out: boolean
}

/** Light that falls through the pergola and slowly comes and goes, with dust floating in it. */
export function Sunbeams({ timeOfDay, out }: SunbeamsProps) {
  return (
    <div className="wild-group" data-time={timeOfDay} data-out={out}>
      <div className="sunbeams" data-time={timeOfDay}>
        {BEAMS.map(({ left, width, length, bright, seconds }) => (
          <i
            key={left}
            className="sunbeam"
            style={
              {
                left: `${left}%`,
                width: `${width}%`,
                height: `${length}%`,
                '--bright': bright,
                '--breath': `${seconds}s`,
                '--head': `${-left / 3}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="dust">
        {DUST.map((style, index) => (
          <i key={index} className="light" style={style} />
        ))}
      </div>
    </div>
  )
}
