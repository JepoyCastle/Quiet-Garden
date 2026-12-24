import { afterEach, describe, expect, it, vi } from 'vitest'
import { inTurn } from './localStore.ts'

/** Lets in one holder at a time, like navigator.locks. */
function fakeLocks() {
  let last: Promise<unknown> = Promise.resolve()
  return {
    request(_name: string, callback: () => Promise<unknown>) {
      last = last.then(callback)
      return last
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('two tabs that change the garden in the same instant', () => {
  it('keeps both changes, although one tab sees the work of the other a little later', async () => {
    vi.stubGlobal('navigator', { locks: fakeLocks() })
    const seen = { here: ['a'], there: ['a'] }
    const plant = (tab: keyof typeof seen, name: string) => () => {
      const list = [...seen[tab], name]
      seen[tab] = list
      setTimeout(() => {
        seen.here = list
        seen.there = list
      }, 20)
    }
    await Promise.all([inTurn(plant('here', 'b')), inTurn(plant('there', 'c'))])
    await vi.waitFor(() => expect(seen.here).toEqual(['a', 'b', 'c']))
    expect(seen.there).toEqual(['a', 'b', 'c'])
  })

  it('passes on what went wrong, and lets the next one in', async () => {
    vi.stubGlobal('navigator', { locks: fakeLocks() })
    const failing = inTurn(() => {
      throw new Error('taken')
    })
    const next = inTurn(() => 'planted')
    await expect(failing).rejects.toThrow('taken')
    expect(await next).toBe('planted')
  })

  it.each([
    ['has no locks', {}],
    ['refuses the lock', { locks: { request: () => Promise.reject(new Error('blocked')) } }],
  ])('makes the change once in a browser that %s', async (_case, navigator) => {
    vi.stubGlobal('navigator', navigator)
    const change = vi.fn(() => 'planted')
    expect(await inTurn(change)).toBe('planted')
    expect(change).toHaveBeenCalledTimes(1)
  })
})
