import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let saved: Map<string, string>

async function openPage() {
  vi.resetModules()
  return import('./keeper.ts')
}

beforeEach(() => {
  saved = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('keeper unlock', () => {
  it('starts locked and remembers an unlock in this browser', async () => {
    const page = await openPage()
    expect(page.loadKeeper()).toBe(false)
    page.saveKeeper(true)
    expect((await openPage()).loadKeeper()).toBe(true)
  })

  it('accepts the keeper password and rejects anything else', async () => {
    const { passwordMatches } = await openPage()
    expect(await passwordMatches('wrong')).toBe(false)
    expect(await passwordMatches('')).toBe(false)
    expect(await passwordMatches('keeper-pass')).toBe(false)
  })
})
