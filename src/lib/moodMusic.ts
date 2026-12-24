/**
 * Soft looping moods, made with the Web Audio API like the rest of the garden sounds.
 * Each one is a slow pad and a few quiet notes, so it can sit under the rain without crowding it.
 */

export const MOOD_IDS = ['dew', 'pond', 'lanterns'] as const
export type MoodId = (typeof MOOD_IDS)[number]

export const MOOD_LABELS: Record<MoodId, string> = {
  dew: 'Morning dew',
  pond: 'Pond hush',
  lanterns: 'Evening lanterns',
}

export function isMoodId(value: unknown): value is MoodId {
  return typeof value === 'string' && (MOOD_IDS as readonly string[]).includes(value)
}

interface MoodScore {
  pad: readonly number[]
  notes: readonly number[]
  stepMs: number
  padType: OscillatorType
  noteType: OscillatorType
}

const SCORES: Record<MoodId, MoodScore> = {
  dew: {
    pad: [196, 246.94, 293.66],
    notes: [392, 440, 493.88, 587.33, 659.25],
    stepMs: 1400,
    padType: 'sine',
    noteType: 'triangle',
  },
  pond: {
    pad: [146.83, 174.61, 220],
    notes: [293.66, 329.63, 392, 440, 493.88],
    stepMs: 1900,
    padType: 'sine',
    noteType: 'sine',
  },
  lanterns: {
    pad: [130.81, 164.81, 196],
    notes: [261.63, 311.13, 349.23, 392, 466.16],
    stepMs: 1700,
    padType: 'triangle',
    noteType: 'sine',
  },
}

export interface MoodBed {
  level: GainNode
  stop: () => void
}

const MUSIC_VOLUME = 0.22
const NOTE_VOLUME = 0.07
const PAD_VOLUME = 0.045

export function createMoodBed(context: AudioContext, out: AudioNode, mood: MoodId): MoodBed {
  const score = SCORES[mood]
  const level = context.createGain()
  level.gain.value = 0
  level.connect(out)

  const pads = score.pad.map((frequency) => {
    const voice = context.createOscillator()
    const gain = context.createGain()
    voice.type = score.padType
    voice.frequency.value = frequency
    gain.gain.value = PAD_VOLUME
    voice.connect(gain).connect(level)
    voice.start()
    return { voice, gain }
  })

  let step = 0
  const playNote = () => {
    const frequency = score.notes[step % score.notes.length]!
    step += 1
    const now = context.currentTime
    const note = context.createOscillator()
    const gain = context.createGain()
    note.type = score.noteType
    note.frequency.setValueAtTime(frequency, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(NOTE_VOLUME, now + 0.08)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6)
    note.connect(gain).connect(level)
    note.start(now)
    note.stop(now + 1.7)
    note.onended = () => {
      note.disconnect()
      gain.disconnect()
    }
  }
  playNote()
  const timer = globalThis.setInterval(playNote, score.stepMs)

  level.gain.setTargetAtTime(MUSIC_VOLUME, context.currentTime, 0.8)

  return {
    level,
    stop() {
      globalThis.clearInterval(timer)
      for (const { voice, gain } of pads) {
        voice.stop()
        voice.disconnect()
        gain.disconnect()
      }
      level.disconnect()
    },
  }
}
