import { useEffect, useRef, useSyncExternalStore } from 'react'
import { clearShower, createShower, drawStillShower, playShower } from './ground/shower.ts'
import './RainOverlay.css'

/** Matches the opacity transition in RainOverlay.css. */
const FADE_MS = 1500

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

function subscribeToReducedMotion(onChange: () => void): () => void {
  reducedMotion.addEventListener('change', onChange)
  return () => reducedMotion.removeEventListener('change', onChange)
}

/** Gentle rain over the whole garden. Never blocks clicks. */
export function RainOverlay({ raining }: { raining: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const showerRef = useRef(createShower())
  const visible = useRef(false)
  const still = useSyncExternalStore(subscribeToReducedMotion, () => reducedMotion.matches)

  useEffect(() => {
    const canvas = canvasRef.current
    if (raining) visible.current = true
    if (!canvas || !visible.current) return
    const shower = showerRef.current
    const stop = still ? drawStillShower(canvas, shower) : playShower(canvas, shower)
    if (raining) return stop
    // Keep falling while the canvas fades out, then stop completely.
    const timer = window.setTimeout(() => {
      stop()
      clearShower(canvas, shower)
      visible.current = false
    }, FADE_MS)
    return () => {
      window.clearTimeout(timer)
      stop()
    }
  }, [raining, still])

  return (
    <canvas
      ref={canvasRef}
      className="rain-overlay pointer-events-none fixed inset-0 z-10 h-full w-full"
      data-raining={raining || undefined}
      aria-hidden="true"
    />
  )
}
