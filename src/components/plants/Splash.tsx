import type { CSSProperties } from 'react'
import type { GrowthStage, PlantType, ZoneId } from '../../lib/types.ts'
import { containerFor } from './containers/index.ts'
import { topOf } from './stature.ts'
import './Splash.css'

interface Drop {
  /** Sideways from the middle of the plant, before the plant's spread is applied. */
  x: number
  /** Down from the soil line. */
  y: number
  /** 0 lands on the soil, 1 near the top of the leaves. */
  height: number
  size: number
  /** Seconds before it starts to fall. */
  at: number
}

const DROPS: Drop[] = [
  { x: -26, y: 0, height: 1, size: 5, at: 0 },
  { x: 0, y: 1, height: 0, size: 5.4, at: 0.06 },
  { x: 30, y: 0, height: 0.86, size: 4.4, at: 0.13 },
  { x: -17, y: 3, height: 0, size: 4, at: 0.2 },
  { x: -42, y: 0, height: 0.45, size: 3.8, at: 0.25 },
  { x: 20, y: 2, height: 0, size: 4.4, at: 0.3 },
]

const FALL_SECONDS = 0.42
const FALL_FROM = -150

const HOPS = [
  { dx: -13, dy: 9, r: 2 },
  { dx: -5, dy: 15, r: 2.4 },
  { dx: 6, dy: 14, r: 2.2 },
  { dx: 14, dy: 8, r: 1.8 },
]

interface SplashProps {
  type: PlantType
  stage: GrowthStage
  zone: ZoneId
  className?: string
}

const vars = (values: Record<`--${string}`, string>) => values as CSSProperties

function FallingDrop({ drop: { x, y, height, size, at } }: { drop: Drop }) {
  const landed = `${(at + FALL_SECONDS * 0.94).toFixed(2)}s`
  const hop = size / 5
  return (
    <g
      className="splash-target"
      style={vars({ '--x': `${x}px`, '--y': `${y}px`, '--height': String(height) })}
    >
      {height === 0 && (
        <g className="splash-ring" style={vars({ '--at': landed })}>
          <ellipse rx={size * 5} ry={size * 1.4} fill="none" stroke="#dff1f4" strokeWidth="2" />
        </g>
      )}
      <g className="splash-drop" style={vars({ '--at': `${at}s`, '--from': `${FALL_FROM}px` })}>
        <path
          d={`M0 ${-size * 2.4}C${size * 0.5} ${-size * 1.3} ${size} ${-size * 0.7} ${size * 0.95} ${size * 0.1}C${size * 0.85} ${size * 1.15} ${-size * 0.85} ${size * 1.15} ${-size * 0.95} ${size * 0.1}C${-size} ${-size * 0.7} ${-size * 0.4} ${-size * 1.3} 0 ${-size * 2.4}Z`}
          fill="#9fd0dd"
        />
        <ellipse cx={-size * 0.3} cy={-size * 0.1} rx={size * 0.26} ry={size * 0.42} fill="#f2fbfd" />
      </g>
      {HOPS.map(({ dx, dy, r }) => (
        <g
          key={dx}
          className="splash-bead"
          style={vars({
            '--at': landed,
            '--dx': `${(dx * hop).toFixed(1)}px`,
            '--dy': `${(dy * hop).toFixed(1)}px`,
          })}
        >
          <circle r={r * hop} fill="#c4e4ec" />
        </g>
      ))}
    </g>
  )
}

/** One-shot water droplets on the same 200 x 240 canvas as PlantSprite. Remount (via key) to replay. */
export function Splash({ type, stage, zone, className = '' }: SplashProps) {
  const [, soil] = containerFor(type, zone).soil
  const canopy = Math.round((soil - topOf(type, stage, zone)) * 0.75)
  return (
    <svg
      viewBox="0 0 200 240"
      className={`plant-splash ${className}`}
      style={vars({ '--soil-y': `${soil}px`, '--canopy': `${canopy}px` })}
      aria-hidden="true"
    >
      {DROPS.map((drop) => (
        <FallingDrop key={drop.at} drop={drop} />
      ))}
    </svg>
  )
}
