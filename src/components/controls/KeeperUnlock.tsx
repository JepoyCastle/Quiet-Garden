import { useId, useState } from 'react'
import type { SubmitEvent } from 'react'
import { passwordMatches } from '../../lib/keeper.ts'

interface KeeperUnlockProps {
  unlocked: boolean
  onUnlock: () => void
  onLock: () => void
}

/** Lets the garden keeper prove it is them, so they can read every note. */
export function KeeperUnlock({ unlocked, onUnlock, onLock }: KeeperUnlockProps) {
  const fieldId = useId()
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (checking) return
    setChecking(true)
    const ok = await passwordMatches(password)
    setChecking(false)
    if (!ok) {
      setProblem('That password does not match.')
      return
    }
    setPassword('')
    setProblem(null)
    onUnlock()
  }

  if (unlocked) {
    return (
      <section>
        <h2 className="menu-heading">Keeper</h2>
        <p className="mt-1.5 text-[0.9375rem] leading-snug">
          You can read every message left on a tag.
        </p>
        <button type="button" className="quiet-button mt-1.5" onClick={onLock}>
          Lock keeper view
        </button>
      </section>
    )
  }

  return (
    <section>
      <h2 className="menu-heading">Keeper</h2>
      <p className="mt-1.5 text-[0.9375rem] leading-snug">
        If this is your garden, enter the keeper password to read the notes.
      </p>
      <form className="mt-2" onSubmit={(event) => void submit(event)}>
        <label htmlFor={fieldId} className="mb-1.5 block font-bold">
          Password
        </label>
        <div className="cut">
          <input
            id={fieldId}
            className="field"
            type="password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              setProblem(null)
            }}
            autoComplete="current-password"
          />
        </div>
        {problem && (
          <p role="alert" className="mt-2 text-[0.9375rem] font-bold text-[#6f2a1e]">
            {problem}
          </p>
        )}
        <button
          type="submit"
          className="cut cut-press cut-moss mt-2 min-h-11 px-3.5 font-bold"
          disabled={checking}
        >
          Unlock
        </button>
      </form>
    </section>
  )
}
