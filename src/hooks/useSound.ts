import { useCallback, useEffect, useState } from 'react'
import { readSaved, trySave } from '../lib/localStore.ts'
import { isMoodId, type MoodId } from '../lib/moodMusic.ts'
import { soundEngine } from '../lib/soundEngine.ts'

const SOUND_KEY = 'sound'
const MUSIC_KEY = 'music'
const MOOD_KEY = 'mood'

export interface Sound {
  on: boolean
  musicOn: boolean
  mood: MoodId
  toggle(): void
  toggleMusic(): void
  setMood(mood: MoodId): void
}

function savedMood(): MoodId {
  const saved = readSaved(MOOD_KEY)
  return isMoodId(saved) ? saved : 'dew'
}

/** Off until someone turns it on; the choice is remembered in this browser. */
export function useSound(raining: boolean): Sound {
  const [on, setOn] = useState(() => readSaved(SOUND_KEY) === true)
  const [musicOn, setMusicOn] = useState(() => readSaved(MUSIC_KEY) === true)
  const [mood, setMoodState] = useState(savedMood)

  useEffect(() => soundEngine.setOn(on), [on])
  useEffect(() => soundEngine.setRaining(raining), [raining])
  useEffect(() => soundEngine.setMusic(musicOn), [musicOn])
  useEffect(() => soundEngine.setMood(mood), [mood])

  // After a reload the browser keeps us silent until the first click or key press. Listens on the
  // way down, so that the very first click can already be heard.
  useEffect(() => {
    if (!on && !musicOn) return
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
  }, [on, musicOn])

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

  const toggleMusic = useCallback(() => {
    const next = !musicOn
    trySave(MUSIC_KEY, next)
    setMusicOn(next)
    soundEngine.setMusic(next)
    if (next) void soundEngine.unlock()
  }, [musicOn])

  const setMood = useCallback((next: MoodId) => {
    trySave(MOOD_KEY, next)
    setMoodState(next)
    soundEngine.setMood(next)
  }, [])

  return { on, musicOn, mood, toggle, toggleMusic, setMood }
}
