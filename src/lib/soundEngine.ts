/**
 * Quiet sounds for the garden, made on the spot with the Web Audio API: no recordings, no library.
 *
 * Browsers only allow sound after someone has clicked or pressed a key, so nothing is created
 * until `unlock` is called from such a moment. Until then the engine just remembers what is wanted.
 */

import { createMoodBed, type MoodBed, type MoodId } from './moodMusic.ts'

/** Everything passes through here, so nothing can ever be loud. */
const MASTER_VOLUME = 0.32
/** Takes the edge off anything bright. */
const WARMTH_HZ = 4200

const RAIN_VOLUME = 0.8
const RAIN_LOWPASS_HZ = 760
const RAIN_FADE_S = 1.1
const RAIN_LOOP_S = 7
const RAIN_SEAM_S = 0.6

/** Low to high; walking on to another zone plays that zone's own note. */
const CHIME_NOTES_HZ = [392, 440, 523.25, 587.33, 659.25] as const

interface RainBed {
  source: AudioBufferSourceNode
  level: GainNode
  stop: () => void
}

export class SoundEngine {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  private rain: RainBed | null = null
  private music: MoodBed | null = null
  private rainEnding: ReturnType<typeof setTimeout> | undefined
  private musicEnding: ReturnType<typeof setTimeout> | undefined
  private resting: ReturnType<typeof setTimeout> | undefined
  private on = false
  private raining = false
  private musicOn = false
  private mood: MoodId = 'dew'
  private hidden = false
  private readonly createContext: () => AudioContext

  constructor(createContext: () => AudioContext = () => new AudioContext()) {
    this.createContext = createContext
  }

  /** Sound on or off. Off fades out within a moment and then lets the audio hardware rest. */
  setOn(on: boolean): void {
    this.on = on
    this.settle()
  }

  setRaining(raining: boolean): void {
    this.raining = raining
    this.settle()
  }

  setMusic(on: boolean): void {
    this.musicOn = on
    this.settle()
  }

  setMood(mood: MoodId): void {
    if (this.mood === mood) return
    this.mood = mood
    this.stopMusicNow()
    this.settle()
  }

  /** Silent while the page is in the background. */
  setHidden(hidden: boolean): void {
    this.hidden = hidden
    this.settle()
  }

  /** Call from a click or key press. Resolves true once sound can be heard, or is not wanted. */
  async unlock(): Promise<boolean> {
    if (!this.on && !this.musicOn) return true
    try {
      if (!this.context) this.build()
      // Started right here, inside the click; browsers ignore it if it comes any later.
      await this.context?.resume()
    } catch {
      // No audio on this device. The garden works just as well in silence.
      return true
    }
    this.settle()
    return this.context === null || this.context.state === 'running'
  }

  /** A drop falling into water. */
  plink(): void {
    const audio = this.audible()
    if (!audio) return
    const { context, out } = audio
    const now = context.currentTime
    const drop = context.createOscillator()
    const level = context.createGain()
    // No two drops are quite the same.
    const pitch = 1 + (Math.random() - 0.5) * 0.16
    drop.type = 'sine'
    drop.frequency.setValueAtTime(1180 * pitch, now)
    drop.frequency.exponentialRampToValueAtTime(480 * pitch, now + 0.09)
    pluck(level.gain, now, 0.34, 0.15)
    playOnce(drop, level, out, now + 0.15 + TAIL_S)
  }

  /** A tap on a wooden bar. `note` counts up from 0. */
  chime(note = 2): void {
    const audio = this.audible()
    if (!audio) return
    const { context, out } = audio
    const now = context.currentTime
    const pitch = CHIME_NOTES_HZ[note % CHIME_NOTES_HZ.length] ?? CHIME_NOTES_HZ[0]
    // A wooden bar rings at about 1 and 4 times its note; the higher part is gone at once.
    const partials = [
      { type: 'triangle', times: 1, volume: 0.3, decay: 0.55 },
      { type: 'sine', times: 2, volume: 0.07, decay: 0.4 },
      { type: 'sine', times: 3.93, volume: 0.06, decay: 0.16 },
    ] as const
    for (const { type, times, volume, decay } of partials) {
      const bar = context.createOscillator()
      const level = context.createGain()
      bar.type = type
      bar.frequency.setValueAtTime(pitch * times, now)
      pluck(level.gain, now, volume, decay)
      playOnce(bar, level, out, now + decay + TAIL_S)
    }
  }

  /** Stops everything and gives the audio device back. The engine can be unlocked again later. */
  dispose(): void {
    clearTimeout(this.rainEnding)
    clearTimeout(this.resting)
    this.rain?.stop()
    this.rain = null
    this.stopMusicNow()
    this.master?.disconnect()
    this.master = null
    void this.context?.close().catch(() => {})
    this.context = null
  }

  private build(): void {
    const context = this.createContext()
    const master = context.createGain()
    const warmth = context.createBiquadFilter()
    master.gain.value = 0
    warmth.type = 'lowpass'
    warmth.frequency.value = WARMTH_HZ
    master.connect(warmth).connect(context.destination)
    this.context = context
    this.master = master
  }

  /** Brings what can be heard in line with what is wanted. */
  private settle(): void {
    const { context, master } = this
    if (!context || !master) return
    const wanted = (this.on || this.musicOn) && !this.hidden
    clearTimeout(this.resting)
    if (wanted) void context.resume().catch(() => {})
    else this.resting = setTimeout(() => void context.suspend().catch(() => {}), 700)
    master.gain.setTargetAtTime(wanted ? MASTER_VOLUME : 0, context.currentTime, 0.12)

    if (this.raining && this.on) this.startRain(context, master)
    else this.endRain(context)

    if (this.musicOn) this.startMusic(context, master)
    else this.endMusic(context)
  }

  private startRain(context: AudioContext, out: AudioNode): void {
    clearTimeout(this.rainEnding)
    this.rain ??= createRain(context, out)
    this.rain.level.gain.setTargetAtTime(RAIN_VOLUME, context.currentTime, RAIN_FADE_S)
  }

  private endRain(context: AudioContext): void {
    const { rain } = this
    if (!rain) return
    clearTimeout(this.rainEnding)
    rain.level.gain.setTargetAtTime(0, context.currentTime, RAIN_FADE_S)
    // After five time constants there is nothing left to hear.
    this.rainEnding = setTimeout(() => {
      rain.stop()
      this.rain = null
    }, RAIN_FADE_S * 5000)
  }

  private startMusic(context: AudioContext, out: AudioNode): void {
    clearTimeout(this.musicEnding)
    this.music ??= createMoodBed(context, out, this.mood)
    this.music.level.gain.setTargetAtTime(0.22, context.currentTime, 0.8)
  }

  private endMusic(context: AudioContext): void {
    const { music } = this
    if (!music) return
    clearTimeout(this.musicEnding)
    music.level.gain.setTargetAtTime(0, context.currentTime, 0.6)
    this.musicEnding = setTimeout(() => {
      music.stop()
      if (this.music === music) this.music = null
    }, 3000)
  }

  private stopMusicNow(): void {
    clearTimeout(this.musicEnding)
    this.music?.stop()
    this.music = null
  }

  private audible(): { context: AudioContext; out: AudioNode } | null {
    const { context, master } = this
    if (!context || !master || !this.on || this.hidden || context.state !== 'running') return null
    return { context, out: master }
  }
}

/** The one engine the app uses. */
export const soundEngine = new SoundEngine()

/** Time for the last whisper of a note to reach silence without a click. */
const TAIL_S = 0.03

/** A quick attack, then `decay` seconds until only a hundredth is left. */
function pluck(gain: AudioParam, now: number, volume: number, decay: number): void {
  gain.setValueAtTime(0.0001, now)
  gain.exponentialRampToValueAtTime(volume, now + 0.006)
  gain.exponentialRampToValueAtTime(volume / 100, now + decay)
  gain.linearRampToValueAtTime(0, now + decay + TAIL_S)
}

function playOnce(source: OscillatorNode, level: GainNode, out: AudioNode, until: number): void {
  source.connect(level).connect(out)
  source.onended = () => {
    source.disconnect()
    level.disconnect()
  }
  source.start()
  source.stop(until)
}

/** Noise through a gentle low-pass, swelling and easing a little like real rain. */
function createRain(context: AudioContext, out: AudioNode): RainBed {
  const source = context.createBufferSource()
  const lowpass = context.createBiquadFilter()
  const rumble = context.createBiquadFilter()
  const level = context.createGain()
  source.buffer = createRainNoise(context)
  source.loop = true
  lowpass.type = 'lowpass'
  lowpass.frequency.value = RAIN_LOWPASS_HZ
  lowpass.Q.value = 0.2
  rumble.type = 'highpass'
  rumble.frequency.value = 90
  level.gain.value = 0
  source.connect(lowpass).connect(rumble).connect(level).connect(out)
  source.start()

  const nodes: AudioNode[] = [source, lowpass, rumble, level]
  let gusts: OscillatorNode | null = null
  if (!prefersCalm()) {
    const depth = context.createGain()
    gusts = context.createOscillator()
    gusts.frequency.value = 0.06
    depth.gain.value = 130
    gusts.connect(depth).connect(lowpass.frequency)
    gusts.start()
    nodes.push(gusts, depth)
  }
  return {
    source,
    level,
    stop() {
      source.stop()
      gusts?.stop()
      for (const node of nodes) node.disconnect()
    },
  }
}

/** Half pink, half brown noise, with the end blended into the beginning so the loop has no seam. */
function createRainNoise(context: AudioContext): AudioBuffer {
  const rate = context.sampleRate
  const length = Math.floor(RAIN_LOOP_S * rate)
  const seam = Math.floor(RAIN_SEAM_S * rate)
  const noise = new Float32Array(length + seam)
  let [low, middle, high, brown] = [0, 0, 0, 0]
  for (let i = 0; i < noise.length; i += 1) {
    const white = Math.random() * 2 - 1
    // Paul Kellet's economical pink noise filter.
    low = 0.99765 * low + white * 0.099046
    middle = 0.963 * middle + white * 0.2965164
    high = 0.57 * high + white * 1.0526913
    const pink = (low + middle + high + white * 0.1848) * 0.11
    brown = (brown + 0.02 * white) / 1.02
    noise[i] = pink * 0.5 + brown * 1.6
  }
  for (let i = 0; i < seam; i += 1) {
    const turn = (i / seam) * (Math.PI / 2)
    noise[i] = (noise[i] ?? 0) * Math.sin(turn) + (noise[length + i] ?? 0) * Math.cos(turn)
  }
  const buffer = context.createBuffer(1, length, rate)
  buffer.copyToChannel(noise.subarray(0, length), 0)
  return buffer
}

function prefersCalm(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}
