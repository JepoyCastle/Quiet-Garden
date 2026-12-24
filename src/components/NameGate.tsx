import { useId, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { NAME_MAX_LENGTH } from '../lib/gardenRules.ts'
import { PaperSheet } from './panel/PaperSheet.tsx'
import './panel/materials.css'
import './welcome.css'

interface NameGateProps {
  onSave: (name: string) => void
}

/** First visit on this browser: the garden needs a name before anyone walks in. */
export function NameGate({ onSave }: NameGateProps) {
  const titleId = useId()
  const nameId = useId()
  const problemId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const trimmed = name.trim().slice(0, NAME_MAX_LENGTH)
    if (!trimmed) {
      setProblem('Please write the name you want the garden to remember.')
      inputRef.current?.focus()
      return
    }
    onSave(trimmed)
  }

  return (
    <div className="welcome" role="presentation">
      <form className="welcome__card" onSubmit={submit} aria-labelledby={titleId}>
        <PaperSheet seed="name-gate" />
        <p className="welcome__kicker">Before you walk in</p>
        <h2 id={titleId}>What should we call you?</h2>
        <p>
          The garden remembers this browser, so you will not need to type your name again on a later
          visit. A private window can remember you only until that window closes.
        </p>
        <label htmlFor={nameId} className="mb-1.5 block font-bold">
          Your name
        </label>
        <div className="cut">
          <input
            ref={inputRef}
            id={nameId}
            className="field"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setProblem(null)
            }}
            maxLength={NAME_MAX_LENGTH}
            autoComplete="nickname"
            required
            aria-invalid={problem !== null}
            aria-describedby={problem ? problemId : undefined}
          />
        </div>
        {problem && (
          <p id={problemId} role="alert" className="mt-2 text-[0.9375rem] font-bold text-[#6f2a1e]">
            {problem}
          </p>
        )}
        <div className="welcome__actions">
          <button type="submit" className="cut cut-press cut-moss min-h-11 px-4 font-bold">
            Enter the garden
          </button>
        </div>
      </form>
    </div>
  )
}
