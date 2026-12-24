import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SoundEngine } from './soundEngine.ts'

/** Just enough of the Web Audio API to see what the engine asks of it. */
class FakeParam {
  value = 0
  target = 0
  setValueAtTime = vi.fn((value: number) => void (this.value = value))
  exponentialRampToValueAtTime = vi.fn()
  linearRampToValueAtTime = vi.fn()
  setTargetAtTime = vi.fn((target: number) => void (this.target = target))
}

class FakeNode {
  gain = new FakeParam()
  frequency = new FakeParam()
  Q = new FakeParam()
  type = ''
  buffer: unknown = null
  loop = false
  onended: (() => void) | null = null
  connect = vi.fn((next: unknown) => next)
  disconnect = vi.fn()
  start = vi.fn()
  stop = vi.fn()
}

class FakeContext {
  state = 'suspended'
  currentTime = 0
  sampleRate = 1000
  destination = new FakeNode()
  gains: FakeNode[] = []
  oscillators: FakeNode[] = []
  sources: FakeNode[] = []
  noise: Float32Array = new Float32Array()
  resume = vi.fn(async () => void (this.state = 'running'))
  suspend = vi.fn(async () => void (this.state = 'suspended'))
  close = vi.fn(async () => void (this.state = 'closed'))
  createGain = () => keep(this.gains)
  createOscillator = () => keep(this.oscillators)
  createBufferSource = () => keep(this.sources)
  createBiquadFilter = () => new FakeNode()
  createBuffer = () => ({ copyToChannel: (data: Float32Array) => void (this.noise = data) })
}

function keep(list: FakeNode[]): FakeNode {
  const node = new FakeNode()
  list.push(node)
  return node
}

let contexts: FakeContext[]

function createEngine() {
  return new SoundEngine(() => {
    const context = new FakeContext()
    contexts.push(context)
    return context as unknown as AudioContext
  })
}

async function createPlayingEngine() {
  const engine = createEngine()
  engine.setOn(true)
  await engine.unlock()
  return { engine, context: contexts[0]! }
}

beforeEach(() => {
  contexts = []
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('staying quiet', () => {
  it('touches no audio at all while it is off', async () => {
    const engine = createEngine()
    engine.setRaining(true)
    engine.plink()
    engine.chime()
    expect(await engine.unlock()).toBe(true)
    expect(contexts).toHaveLength(0)
  })

  it('waits for a click even when sound was left on last time', () => {
    const engine = createEngine()
    engine.setOn(true)
    engine.setRaining(true)
    engine.plink()
    expect(contexts).toHaveLength(0)
  })

  it('says so when the browser is not convinced yet, and works on a later click', async () => {
    const { engine, context } = await createPlayingEngine()
    context.state = 'suspended'
    context.resume.mockResolvedValue(undefined)
    expect(await engine.unlock()).toBe(false)
    context.state = 'running'
    expect(await engine.unlock()).toBe(true)
    expect(contexts).toHaveLength(1)
  })

  it('carries on in silence on a device without audio', async () => {
    const engine = new SoundEngine(() => {
      throw new Error('no audio here')
    })
    engine.setOn(true)
    await expect(engine.unlock()).resolves.toBe(true)
    expect(() => {
      engine.plink()
      engine.setRaining(true)
      engine.dispose()
    }).not.toThrow()
  })

  it('fades out and rests when turned off or in the background', async () => {
    const { engine, context } = await createPlayingEngine()
    const master = context.gains[0]!
    expect(master.gain.target).toBeGreaterThan(0)
    expect(master.gain.target).toBeLessThan(0.5)
    engine.setHidden(true)
    expect(master.gain.target).toBe(0)
    engine.plink()
    expect(context.oscillators).toHaveLength(0)
    vi.advanceTimersByTime(1000)
    expect(context.suspend).toHaveBeenCalledTimes(1)
    engine.setHidden(false)
    expect(master.gain.target).toBeGreaterThan(0)
  })
})

describe('drops and chimes', () => {
  it('plays a short falling note for water, and cleans up after itself', async () => {
    const { engine, context } = await createPlayingEngine()
    engine.plink()
    const [drop] = context.oscillators
    expect(drop!.type).toBe('sine')
    expect(drop!.frequency.exponentialRampToValueAtTime.mock.calls[0]![0]).toBeLessThan(
      drop!.frequency.value,
    )
    expect(drop!.stop.mock.calls[0]![0]).toBeCloseTo(0.18)
    drop!.onended!()
    expect(drop!.disconnect).toHaveBeenCalled()
  })

  it('has a note for every zone and never runs out of them', async () => {
    const { engine, context } = await createPlayingEngine()
    for (let note = 0; note < 7; note += 1) engine.chime(note)
    const notes = context.oscillators.filter((bar) => bar.type === 'triangle').map((bar) => bar.frequency.value)
    expect(new Set(notes).size).toBe(5)
    expect(notes[5]).toBe(notes[0])
  })
})

describe('rain', () => {
  it('fades one bed in and out, and lets go of it afterwards', async () => {
    const { engine, context } = await createPlayingEngine()
    engine.setRaining(true)
    engine.setRaining(true)
    expect(context.sources).toHaveLength(1)
    const [source] = context.sources
    const level = context.gains[1]!
    expect(source!.loop).toBe(true)
    expect(level.gain.value).toBe(0)
    expect(level.gain.target).toBeGreaterThan(0)

    engine.setRaining(false)
    expect(level.gain.target).toBe(0)
    expect(source!.stop).not.toHaveBeenCalled()
    vi.advanceTimersByTime(6000)
    expect(source!.stop).toHaveBeenCalledTimes(1)
  })

  it('keeps the same bed when the rain comes back before it has faded', async () => {
    const { engine, context } = await createPlayingEngine()
    engine.setRaining(true)
    engine.setRaining(false)
    vi.advanceTimersByTime(2000)
    engine.setRaining(true)
    vi.advanceTimersByTime(20_000)
    expect(context.sources).toHaveLength(1)
    expect(context.sources[0]!.stop).not.toHaveBeenCalled()
  })

  it('is made of soft noise that never clips', async () => {
    const { engine, context } = await createPlayingEngine()
    engine.setRaining(true)
    const loudest = context.noise.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0)
    expect(loudest).toBeGreaterThan(0.05)
    expect(loudest).toBeLessThan(1)
  })

  it('starts by itself on the first click when it was already raining', async () => {
    const engine = createEngine()
    engine.setOn(true)
    engine.setRaining(true)
    await engine.unlock()
    expect(contexts[0]!.sources).toHaveLength(1)
  })
})

describe('music', () => {
  it('starts a looping mood when music is on, and can change it', async () => {
    const { engine, context } = await createPlayingEngine()
    engine.setMusic(true)
    expect(context.oscillators.length).toBeGreaterThan(0)
    const first = context.oscillators.length
    engine.setMood('pond')
    expect(context.oscillators.length).toBeGreaterThan(first)
    engine.setMusic(false)
    vi.advanceTimersByTime(4000)
    expect(context.oscillators.some((voice) => voice.stop.mock.calls.length > 0)).toBe(true)
  })

  it('can play even when the other garden sounds are off', async () => {
    const engine = createEngine()
    engine.setMusic(true)
    await engine.unlock()
    expect(contexts).toHaveLength(1)
    expect(contexts[0]!.oscillators.length).toBeGreaterThan(0)
  })

  it('keeps playing after the other garden sounds are turned off', async () => {
    const { engine, context } = await createPlayingEngine()
    engine.setMusic(true)
    const playing = context.oscillators.length
    engine.setOn(false)
    expect(context.gains[0]!.gain.target).toBeGreaterThan(0)
    expect(context.oscillators.length).toBe(playing)
    engine.plink()
    expect(context.oscillators.length).toBe(playing)
  })
})

describe('leaving', () => {
  it('stops the rain, closes the device, and can start again', async () => {
    const { engine, context } = await createPlayingEngine()
    engine.setRaining(true)
    engine.dispose()
    expect(context.sources[0]!.stop).toHaveBeenCalled()
    expect(context.close).toHaveBeenCalled()
    engine.plink()
    await engine.unlock()
    expect(contexts).toHaveLength(2)
  })
})
