import { useId, useState } from 'react'
import type { SubmitEvent } from 'react'
import type { KeeperSignIn } from '../../lib/keeper.ts'

interface KeeperUnlockProps {
  unlocked: boolean
  onSignIn: (email: string, password: string) => Promise<KeeperSignIn>
  onSignOut: () => Promise<void>
}

const PROBLEMS: Record<Exclude<KeeperSignIn, 'welcome'>, string> = {
  'no-match': 'That email and password do not match.',
  'not-the-keeper': 'That account is not the keeper of this garden.',
  'not-reached': 'Could not sign in just now. Please try again in a moment.',
}

/** Where the garden keeper signs in, so they can read every note. */
export function KeeperUnlock({ unlocked, onSignIn, onSignOut }: KeeperUnlockProps) {
  const emailId = useId()
  const passwordId = useId()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    const answer = await onSignIn(email, password).catch(() => 'not-reached' as const)
    setBusy(false)
    if (answer !== 'welcome') {
      setProblem(PROBLEMS[answer])
      return
    }
    setPassword('')
    setProblem(null)
  }

  async function lock() {
    if (busy) return
    setBusy(true)
    await onSignOut().catch(() => {})
    setBusy(false)
  }

  if (unlocked) {
    return (
      <section>
        <h2 className="menu-heading">Keeper</h2>
        <p className="mt-1.5 text-[0.9375rem] leading-snug">
          You can read the name and message on every tag.
        </p>
        <button type="button" className="quiet-button mt-1.5" onClick={() => void lock()}>
          Lock keeper view
        </button>
      </section>
    )
  }

  return (
    <section>
      <h2 className="menu-heading">Keeper</h2>
      <p className="mt-1.5 text-[0.9375rem] leading-snug">
        If this is your garden, sign in to read the notes. Visitors do not need this.
      </p>
      <form className="mt-2" onSubmit={(event) => void submit(event)}>
        <label htmlFor={emailId} className="mb-1.5 block font-bold">
          Email
        </label>
        <div className="cut">
          <input
            id={emailId}
            className="field"
            type="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setProblem(null)
            }}
            autoComplete="username"
          />
        </div>
        <label htmlFor={passwordId} className="mt-3 mb-1.5 block font-bold">
          Password
        </label>
        <div className="cut">
          <input
            id={passwordId}
            className="field"
            type="password"
            required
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
          className="cut cut-press cut-moss mt-3 min-h-11 px-3.5 font-bold"
          disabled={busy}
        >
          Sign in
        </button>
      </form>
    </section>
  )
}
