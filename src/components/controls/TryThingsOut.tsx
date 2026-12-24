import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { DayIcon, RestartIcon } from '../panel/icons.tsx'

interface TryThingsOutProps {
  daysAhead: number
  onSkipDay: () => void
  onStartOver: () => Promise<void>
}

export function TryThingsOut({ daysAhead, onSkipDay, onStartOver }: TryThingsOutProps) {
  const [confirming, setConfirming] = useState(false)
  const [restarting, setRestarting] = useState(false)
  const startOverRef = useRef<HTMLButtonElement>(null)
  const keepRef = useRef<HTMLButtonElement>(null)

  function askFirst() {
    flushSync(() => setConfirming(true))
    keepRef.current?.focus()
  }

  function keepGarden() {
    flushSync(() => setConfirming(false))
    startOverRef.current?.focus()
  }

  async function startOver() {
    if (restarting) return
    setRestarting(true)
    try {
      await onStartOver()
    } finally {
      setRestarting(false)
    }
  }

  return (
    <section>
      <h2 className="menu-heading">Try things out</h2>
      <div className="mt-1.5 flex items-center gap-3">
        <button
          type="button"
          onClick={onSkipDay}
          className="cut cut-press cut-wood flex min-h-11 items-center gap-2 px-3.5 font-bold"
        >
          <DayIcon size={22} />
          Simulate +1 day
        </button>
        <span className="text-[0.9375rem] leading-tight">{describeDaysAhead(daysAhead)}</span>
      </div>

      {confirming ? (
        <div role="group" aria-label="Start the garden over" className="mt-3">
          <p className="text-[0.9375rem] leading-snug">
            This clears every plant in every zone and brings back the ones it began with.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={() => void startOver()}
              className="cut cut-press cut-moss min-h-11 px-3.5 font-bold"
            >
              Yes, start over
            </button>
            <button ref={keepRef} type="button" onClick={keepGarden} className="quiet-button">
              Keep this garden
            </button>
          </div>
        </div>
      ) : (
        <button
          ref={startOverRef}
          type="button"
          onClick={askFirst}
          className="quiet-button mt-1.5 flex items-center gap-2"
        >
          <RestartIcon size={20} />
          Start the garden over
        </button>
      )}
    </section>
  )
}

function describeDaysAhead(days: number): string {
  if (days === 0) return 'Set to today'
  return days === 1 ? '1 day ahead' : `${days} days ahead`
}
