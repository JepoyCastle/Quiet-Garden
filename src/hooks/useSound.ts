import { useCallback, useEffect, useState } from 'react'
import { readSaved, trySave } from '../lib/localStore.ts'
import { soundEngine } from '../lib/soundEngine.ts'

const SOUND_KEY = 'sound'

export interface Sound {
  on: boolean
  toggle(): void
}

/** Off until someone turns it on; the choice is remembered in this browser. */
export function useSound(raining: boolean): Sound {
  const [on, setOn] = useState(() => readSaved(SOUND_KEY) === true)

  useEffect(() => soundEngine.setOn(on), [on])
  useEffect(() => soundEngine.setRaining(raining), [raining])

  // After a reload the browser keeps us silent until the first click or key press. Listens on the
  // way down, so that the very first click can already be heard.
  useEffect(() => {
    if (!on) return
    const stopListening = () => {
      window.removeEventListener('click', unlock, true)
      window.removeEventListener('keydown', unlock, true)
    }
    const unlock = () => {
      // Keys such as Escape do not count, and trying anyway would spoil the click that does.
      if (navigator.userActivation?.isActive === false) return
      void soundEngine.unlock().then((unlocked) => {
        if (unlocked) stopListening()
      })
    }
    window.addEventListener('click', unlock, true)
    window.addEventListener('keydown', unlock, true)
    return stopListening
  }, [on])

  useEffect(() => {
    const follow = () => soundEngine.setHidden(document.hidden)
    document.addEventListener('visibilitychange', follow)
    return () => {
      document.removeEventListener('visibilitychange', follow)
      soundEngine.dispose()
    }
  }, [])

  const toggle = useCallback(() => {
    const next = !on
    trySave(SOUND_KEY, next)
    setOn(next)
    soundEngine.setOn(next)
    // This runs inside the click that asked for sound, which is what browsers want to see.
    if (next) void soundEngine.unlock().then(() => soundEngine.chime())
  }, [on])

  return { on, toggle }
}
