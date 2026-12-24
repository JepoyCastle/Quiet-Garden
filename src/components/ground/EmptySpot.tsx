import type { ComponentType } from 'react'

export interface EmptySpotProps {
  /** Position in reading order, starting at 1. */
  number: number
  selected: boolean
  /** What marks the place in this zone. */
  Marker: ComponentType<{ number: number }>
  /** False while it is far outside the window: still there for the keyboard, but not painted. */
  drawn: boolean
  onClaim: () => void
}

const RING = 'M75 43C114 42 142 55 143 75C144 97 112 109 74 109C35 109 8 96 8 75C9 56 38 43 75 43Z'

/** A place nobody has claimed yet. */
export function EmptySpot({ number, selected, Marker, drawn, onClaim }: EmptySpotProps) {
  return (
    <button
      type="button"
      className="empty-spot relative"
      aria-label={`Plant here (spot ${number})`}
      data-selected={selected || undefined}
      onClick={onClaim}
    >
      {drawn && (
        <>
          <svg viewBox="0 0 150 120" className="h-full w-full overflow-visible" aria-hidden="true">
            <path className="empty-spot-halo" d={RING} />
            <path className="empty-spot-ring" d={RING} />
            <Marker number={number} />
          </svg>
          <span className="empty-spot-label" aria-hidden="true">
            Plant here
          </span>
        </>
      )}
    </button>
  )
}
