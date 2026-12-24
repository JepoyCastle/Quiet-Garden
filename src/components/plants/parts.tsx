import type { ReactNode } from 'react'
import type { GrowthStage, PlantMood } from '../../lib/types.ts'
import { closedPath, cutEllipse } from './geometry.ts'
import type { Point } from './geometry.ts'

/** Every plant is a component drawn for one stage and one mood. */
export interface PlantArtProps {
  stage: GrowthStage
  mood: PlantMood
}

/** A flat piece of colour. `fill` is usually a palette variable from PlantSprite.css. */
export interface Shape {
  d: string
  fill: string
  /** Gives the piece the round-cornered contour line shared by every plant and pot. */
  ink?: boolean
}

export function Shapes({ of: shapes }: { of: readonly Shape[] }) {
  return shapes.map((shape, index) => (
    <path key={index} d={shape.d} fill={shape.fill} className={shape.ink ? 'ink' : undefined} />
  ))
}

/** One contour around several pieces taken together. Goes underneath them. */
export function contour(shapes: readonly Shape[]): Shape {
  return { d: shapes.map((shape) => shape.d).join(''), fill: 'var(--ink)', ink: true }
}

/** Gentle sway around a point in the soil. Different layers move slightly out of step. */
export function Sway({
  from,
  layer = 0,
  stiff = false,
  children,
}: {
  from: Point
  layer?: 0 | 1 | 2
  /** For heavy plants that only nod in the wind. */
  stiff?: boolean
  children: ReactNode
}) {
  return (
    <g
      className={`plant-sway plant-sway-${layer} ${stiff ? 'plant-sway-stiff' : ''}`}
      style={{ transformOrigin: `${from[0]}px ${from[1]}px` }}
    >
      {children}
    </g>
  )
}

export type Bead = readonly [x: number, y: number, radius: number]

/** Dew beads. Always in the drawing, only visible while the plant is fresh. */
export function Dew({ beads }: { beads: readonly Bead[] }) {
  return (
    <g className="plant-dew">
      {beads.map(([x, y, r], index) => (
        <g key={index}>
          <ellipse cx={x + r * 0.2} cy={y + r * 0.45} rx={r * 1.02} ry={r} fill="#24382b" opacity="0.22" />
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.96} fill="#cfe8ee" />
          <ellipse cx={x + r * 0.2} cy={y + r * 0.3} rx={r * 0.62} ry={r * 0.5} fill="#a5ced9" />
          <ellipse cx={x - r * 0.34} cy={y - r * 0.36} rx={r * 0.34} ry={r * 0.28} fill="#ffffff" />
        </g>
      ))}
    </g>
  )
}

/** A few pale flecks that settle while the plant sleeps. */
export function Dust({ at }: { at: readonly Point[] }) {
  return (
    <g className="plant-dust" fill="#f1ece0">
      {at.map(([x, y], index) => (
        <ellipse key={index} cx={x} cy={y} rx={1.3 + (index % 3) * 0.45} ry={1 + (index % 2) * 0.35} />
      ))}
    </g>
  )
}

/** Soil filling the top of a pot, with a few crumbs. Darker when damp, pale when dry. */
export function Soil({ at: [cx, cy], rx, ry }: { at: Point; rx: number; ry: number }) {
  return (
    <>
      <path d={cutEllipse(cx, cy, rx, ry, 4, 0.03)} fill="var(--soil)" />
      <path
        d={cutEllipse(cx - rx * 0.2, cy + ry * 0.12, rx * 0.68, ry * 0.6, 9, 0.12)}
        fill="var(--soil-light)"
      />
      {(
        [
          [-0.72, 0.2, 2.6],
          [-0.42, 0.62, 2],
          [0.5, 0.45, 2.8],
          [0.72, -0.1, 2.1],
          [0.2, 0.74, 1.8],
        ] as const
      ).map(([dx, dy, r]) => (
        <ellipse
          key={dx}
          cx={cx + dx * rx}
          cy={cy + dy * ry}
          rx={r}
          ry={r * 0.7}
          fill="var(--soil-deep)"
        />
      ))}
    </>
  )
}

/** Little heap of soil with something resting in it. */
export function SeedMound({ at: [x, y], children }: { at: Point; children: ReactNode }) {
  return (
    <>
      <path
        d={closedPath([
          [x - 25, y + 2],
          [x - 18, y - 5],
          [x - 8, y - 11],
          [x + 3, y - 12],
          [x + 13, y - 8],
          [x + 21, y - 2],
          [x + 25, y + 3],
          [x + 10, y + 7],
          [x - 11, y + 7],
        ])}
        className="ink"
        fill="var(--soil-light)"
      />
      <path
        d={closedPath([
          [x + 4, y - 11],
          [x + 13, y - 8],
          [x + 21, y - 2],
          [x + 25, y + 3],
          [x + 10, y + 7],
          [x + 2, y + 6],
          [x + 11, y + 1],
          [x + 10, y - 5],
        ])}
        fill="var(--soil-deep)"
      />
      {children}
      <path
        d={closedPath([
          [x - 17, y + 1],
          [x - 10, y - 5],
          [x - 3, y - 4],
          [x + 4, y - 6],
          [x + 12, y - 2],
          [x + 16, y + 3],
          [x + 5, y + 6],
          [x - 9, y + 6],
        ])}
        fill="var(--soil)"
      />
      <ellipse cx={x - 13} cy={y + 2} rx="2.4" ry="1.7" fill="var(--soil-deep)" />
      <ellipse cx={x - 2} cy={y + 1} rx="1.8" ry="1.3" fill="var(--soil-light)" />
      <ellipse cx={x + 7} cy={y + 3} rx="2.2" ry="1.5" fill="var(--soil-deep)" />
      <SleepingLeaf at={[x + 3, y + 2]} />
    </>
  )
}

/** A fallen leaf that tucks a sleeping seed in like a blanket. */
function SleepingLeaf({ at: [x, y] }: { at: Point }) {
  return (
    <g className="plant-blanket" style={{ transformOrigin: `${x + 16}px ${y}px` }}>
      <path
        d={`M${x + 19} ${y + 1}C${x + 12} ${y - 14} ${x - 8} ${y - 19} ${x - 19} ${y - 6}C${x - 14} ${y + 5} ${x + 6} ${y + 9} ${x + 19} ${y + 1}Z`}
        className="ink"
        fill="#a3b184"
      />
      <path
        d={`M${x + 19} ${y + 1}C${x + 12} ${y - 14} ${x - 8} ${y - 19} ${x - 19} ${y - 6}C${x - 8} ${y - 9} ${x + 8} ${y - 8} ${x + 19} ${y + 1}Z`}
        fill="#c1cba0"
      />
      <path
        d={`M${x + 27} ${y + 3}C${x + 22} ${y - 1} ${x + 8} ${y - 8} ${x - 17} ${y - 6}C${x + 6} ${y - 7} ${x + 20} ${y + 1} ${x + 26} ${y + 5}Z`}
        fill="#76895f"
      />
    </g>
  )
}
