import { useId } from 'react'
import { MOOD_IDS, MOOD_LABELS, type MoodId } from '../../lib/moodMusic.ts'

interface MusicPickerProps {
  on: boolean
  mood: MoodId
  onToggle: () => void
  onMood: (mood: MoodId) => void
}

/** Turns the looping garden music on or off, and picks which mood is playing. */
export function MusicPicker({ on, mood, onToggle, onMood }: MusicPickerProps) {
  const groupName = useId()
  return (
    <section>
      <h2 className="menu-heading">Music</h2>
      <button
        type="button"
        className="cut cut-press cut-wood mt-1.5 flex min-h-11 items-center px-3.5 font-bold"
        aria-pressed={on}
        onClick={onToggle}
      >
        {on ? 'Music is on' : 'Music is off'}
      </button>
      <fieldset className="mt-2">
        <legend className="sr-only">Mood</legend>
        <div className="marker-list">
          {MOOD_IDS.map((id) => (
            <label key={id} className="marker-option">
              <input
                type="radio"
                className="sr-only"
                name={groupName}
                checked={mood === id}
                onChange={() => onMood(id)}
              />
              {MOOD_LABELS[id]}
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  )
}
