import { useEffect, useId, useRef, useState } from 'react'
import type { WelcomePhase } from '../lib/welcome.ts'
import { PaperSheet } from './panel/PaperSheet.tsx'
import './panel/materials.css'
import './welcome.css'

const TUTORIAL = [
  {
    title: 'Walk the garden',
    text: 'The signs take you from the Sunny Lawn to the Lotus Pond, the Orchid Pergola, the Kitchen Rack and the Small Orchard. There is always room for one more plant.',
  },
  {
    title: 'Plant a seed',
    text: 'Choose an empty place and pick a plant. You can keep two plants on this browser. A short message for Jepoy is optional. Anything can grow anywhere.',
  },
  {
    title: 'Water with care',
    text: 'Open a plant you planted and give it a drink. The first drink wakes a seed. After that a plant grows at most one step a day.',
  },
  {
    title: 'Leave a word',
    text: 'The note on your tag is a message for Jepoy, who keeps the garden. Other visitors will not see it. Jump to my plant finds yours, wherever it is growing.',
  },
  {
    title: 'Nothing here dies',
    text: 'A plant that waits too long dozes off. It does not wither away. Water it, and it wakes. That is the whole of the care this garden asks for.',
  },
] as const

interface WelcomeProps {
  phase: Exclude<WelcomePhase, 'done'>
  onWalkIn: () => void
  onSkip: () => void
  onFinishTutorial: () => void
}

export function Welcome({ phase, onWalkIn, onSkip, onFinishTutorial }: WelcomeProps) {
  const titleId = useId()
  const cardRef = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(0)
  const last = step === TUTORIAL.length - 1
  const lesson = TUTORIAL[step]!

  useEffect(() => {
    cardRef.current?.focus()
  }, [phase, step])

  return (
    <div className="welcome" role="presentation">
      <div
        ref={cardRef}
        className="welcome__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <PaperSheet seed={phase === 'splash' ? 'welcome-splash' : `welcome-step-${step}`} />
        {phase === 'splash' ? (
          <>
            <p className="welcome__kicker">A shared garden</p>
            <h2 id={titleId}>The Quiet Garden</h2>
            <p>
              This is a small garden for friends and family. You claim a place, plant a seed, water
              what you planted, and leave a message for Jepoy on a wooden tag.
            </p>
            <p>
              The garden is a way of keeping each other company. A plant stands for someone you are
              looking after. Water is a short visit. A note is a word left for Jepoy, who keeps the
              garden. Nothing here dies: a plant that is left alone dozes off, and wakes the moment
              somebody comes back to water it.
            </p>
            <div className="welcome__actions">
              <button type="button" className="cut cut-press cut-moss min-h-11 px-4 font-bold" onClick={onWalkIn}>
                Come in
              </button>
              <button type="button" className="quiet-button" onClick={onSkip}>
                Skip for now
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="welcome__kicker">
              A short walk, {step + 1} of {TUTORIAL.length}
            </p>
            <h2 id={titleId}>{lesson.title}</h2>
            <p>{lesson.text}</p>
            <div className="welcome__actions">
              {step > 0 && (
                <button type="button" className="quiet-button" onClick={() => setStep(step - 1)}>
                  Back
                </button>
              )}
              <button
                type="button"
                className="cut cut-press cut-moss min-h-11 px-4 font-bold"
                onClick={() => (last ? onFinishTutorial() : setStep(step + 1))}
              >
                {last ? 'Start gardening' : 'Next'}
              </button>
              <button type="button" className="quiet-button" onClick={onSkip}>
                Skip
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
