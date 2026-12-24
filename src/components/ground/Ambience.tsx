import type { TimeOfDay } from '../../lib/timeOfDay.ts'

interface AmbienceProps {
  /** Open to the sky, so the shadows of clouds pass over. */
  open: boolean
  timeOfDay: TimeOfDay
  raining: boolean
}

/** The light over the garden. Each time of day is a palette in GardenPlot.css; rain cools it. */
export function Ambience({ open, timeOfDay, raining }: AmbienceProps) {
  return (
    <div
      className="ambience"
      data-time={timeOfDay}
      data-raining={raining || undefined}
      aria-hidden="true"
    >
      <div className="ambience-tint" />
      <div className="ambience-glow" />
      {open && (
        <div className="ambience-clouds">
          <span className="cloud-shadow" />
          <span className="cloud-shadow cloud-shadow-late" />
        </div>
      )}
      <div className="ambience-cool" />
      <div className="ambience-mist" />
    </div>
  )
}
