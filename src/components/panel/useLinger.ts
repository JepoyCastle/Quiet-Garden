import { useEffect, useState } from 'react'

/** Holds on to the last value for a moment after it becomes null, so it can be animated away. */
export function useLinger<T>(value: T | null, forMs: number): T | null {
  const [held, setHeld] = useState(value)
  if (value !== null && value !== held) setHeld(value)

  const gone = value === null
  useEffect(() => {
    if (!gone) return
    const timer = window.setTimeout(() => setHeld(null), forMs)
    return () => window.clearTimeout(timer)
  }, [gone, forMs])

  return value ?? held
}
