import { useEffect, useRef } from 'react'
import type { AnimationEvent, CSSProperties, ReactNode } from 'react'

interface ScatteredProps {
  className: string
  count: number
  /** Seconds one round takes. Every copy differs a little, so they never fall into step. */
  seconds: number
  /** Puts a copy where it will be for the next round. False when there is no room for it now. */
  place: (copy: HTMLElement) => boolean
  children: (index: number) => ReactNode
}

/**
 * A few copies of something small that shows itself for a while and then turns up elsewhere.
 * The showing is a CSS animation; a copy only moves house between two rounds, while it cannot
 * be seen, so nothing has to run in between. `place` always aims for what is in the window.
 */
export function Scattered({ className, count, seconds, place, children }: ScatteredProps) {
  const root = useRef<HTMLDivElement>(null)

  // Not before the layer around it is known, which `place` measures. Until then they are hidden.
  useEffect(() => {
    for (const copy of root.current?.children ?? []) settle(copy as HTMLElement, place)
  }, [place, count])

  function moveOn(event: AnimationEvent<HTMLElement>) {
    if (event.target !== event.currentTarget) return
    settle(event.currentTarget, place)
    startAfresh(event.currentTarget)
  }

  return (
    <div ref={root} className="contents">
      {Array.from({ length: count }, (_, index) => {
        const duration = seconds * (0.84 + ((index * 0.618) % 1) * 0.36)
        const head = ((index + 0.35) / count) * duration
        return (
          <span
            key={index}
            className={className}
            style={
              {
                visibility: 'hidden',
                '--round': `${duration.toFixed(2)}s`,
                '--head': `${(-head).toFixed(2)}s`,
              } as CSSProperties
            }
            onAnimationIteration={moveOn}
          >
            {children(index)}
          </span>
        )
      })}
    </div>
  )
}

function settle(copy: HTMLElement, place: ScatteredProps['place']) {
  copy.style.visibility = place(copy) ? '' : 'hidden'
}

/**
 * A new place can mean a new way to go, given as custom properties. An animation that already
 * runs on the compositor may keep following the old ones, so the next round is a new animation.
 */
function startAfresh(copy: HTMLElement) {
  copy.style.setProperty('--head', '0s')
  copy.style.animationName = 'none'
  void getComputedStyle(copy).animationName
  copy.style.animationName = ''
}
