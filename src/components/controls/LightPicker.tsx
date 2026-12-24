import { useId } from 'react'
import { TIME_LABELS, TIMES_OF_DAY } from '../../lib/timeOfDay.ts'
import type { TimeOfDay } from '../../lib/timeOfDay.ts'

interface LightPickerProps {
  /** The light by the visitor's own clock. */
  localTime: TimeOfDay
  /** A light being tried on, or null to follow the clock. */
  preview: TimeOfDay | null
  onPreview: (time: TimeOfDay | null) => void
}

export function LightPicker({ localTime, preview, onPreview }: LightPickerProps) {
  const groupName = useId()
  return (
    <fieldset>
      <legend className="menu-heading">Light</legend>
      <div className="marker-list">
        {[null, ...TIMES_OF_DAY].map((time) => (
          <label key={time ?? 'clock'} className="marker-option">
            <input
              type="radio"
              className="sr-only"
              name={groupName}
              checked={time === preview}
              onChange={() => onPreview(time)}
            />
            <span className="light-dot" data-time={time ?? localTime} aria-hidden="true" />
            {time ? TIME_LABELS[time] : 'Local time'}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
