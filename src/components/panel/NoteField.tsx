import { useId } from 'react'
import type { Ref } from 'react'
import { NOTE_MAX_LENGTH } from '../../lib/gardenRules.ts'

/** Only mention the limit once it is close enough to matter. */
const HINT_BELOW = 20

interface NoteFieldProps {
  label: string
  value: string
  onChange: (note: string) => void
  inputRef?: Ref<HTMLInputElement>
  readOnly?: boolean
}

export function NoteField({ label, value, onChange, inputRef, readOnly }: NoteFieldProps) {
  const inputId = useId()
  const hintId = useId()
  const left = NOTE_MAX_LENGTH - value.length
  const showHint = left <= HINT_BELOW

  return (
    <>
      <label htmlFor={inputId} className="mb-1.5 block font-bold">
        {label}
      </label>
      <div className="cut">
        <input
          ref={inputRef}
          id={inputId}
          className="field font-hand"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={NOTE_MAX_LENGTH}
          readOnly={readOnly}
          autoComplete="off"
          aria-describedby={showHint ? hintId : undefined}
        />
      </div>
      {showHint && (
        <p id={hintId} className="mt-1.5 text-sm">
          {left === 0 ? 'That is all the tag can hold.' : `Room for ${left} more.`}
        </p>
      )}
    </>
  )
}
