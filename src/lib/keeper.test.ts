import { afterEach, describe, expect, it, vi } from 'vitest'

interface Line {
  signIn?: { error: { code?: string } | null }
  isKeeper?: { data: unknown; error: unknown }
  tags?: { data: unknown; error: unknown }
  session?: object | null
  /** The goodbye never arrives. */
  hangs?: boolean
}

/** Loads the module with a pretend line to Supabase that gives these answers. */
async function openPage(line: Line | null) {
  vi.resetModules()
  const signOut = vi.fn(
    (): Promise<unknown> => (line?.hangs ? new Promise(() => {}) : Promise.resolve({ error: null })),
  )
  const signIn = vi.fn(async (_with: object) => line?.signIn ?? { error: null })
  const rpc = vi.fn(async (name: string) => (name === 'is_keeper' ? line?.isKeeper : line?.tags))
  const auth = {
    signInWithPassword: signIn,
    signOut,
    getSession: async () => ({ data: { session: line?.session ?? null } }),
  }
  vi.doMock('./supabase.ts', () => ({ keeperLine: line && { auth, rpc }, KEEPER_KEY: 'keeper' }))
  return { ...(await import('./keeper.ts')), signIn, signOut, rpc }
}

afterEach(() => {
  vi.doUnmock('./supabase.ts')
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('signing in as the keeper', () => {
  it('lets in an account that the database knows as the keeper', async () => {
    const page = await openPage({ isKeeper: { data: true, error: null } })
    expect(await page.signInKeeper(' me@example.test ', 'secret')).toBe('welcome')
    expect(page.signIn).toHaveBeenCalledWith({ email: 'me@example.test', password: 'secret' })
    expect(page.signOut).not.toHaveBeenCalled()
  })

  it('turns away a wrong password, and any other account', async () => {
    const wrong = await openPage({ signIn: { error: { code: 'invalid_credentials' } } })
    expect(await wrong.signInKeeper('me@example.test', 'nope')).toBe('no-match')

    const stranger = await openPage({ isKeeper: { data: false, error: null } })
    expect(await stranger.signInKeeper('you@example.test', 'secret')).toBe('not-the-keeper')
    expect(stranger.signOut).toHaveBeenCalledWith({ scope: 'local' })
  })

  it('stays out when the garden does not answer', async () => {
    const offline = await openPage({ signIn: { error: {} } })
    expect(await offline.signInKeeper('me@example.test', 'secret')).toBe('not-reached')

    const halfway = await openPage({ isKeeper: { data: null, error: { code: '' } } })
    expect(await halfway.signInKeeper('me@example.test', 'secret')).toBe('not-reached')
    expect(halfway.signOut).toHaveBeenCalled()
  })

  it('has nobody to let in without a shared garden', async () => {
    const page = await openPage(null)
    expect(await page.signInKeeper('me@example.test', 'secret')).toBe('not-reached')
    expect(await page.readTags()).toBeNull()
  })
})

describe('locking the keeper view', () => {
  it('forgets the sign-in even if the garden cannot be told', async () => {
    vi.useFakeTimers()
    const removeItem = vi.fn()
    vi.stubGlobal('localStorage', { removeItem })
    const page = await openPage({ hangs: true })
    const done = page.signOutKeeper()
    await vi.advanceTimersByTimeAsync(1000)
    await done
    expect(removeItem).toHaveBeenCalledWith('keeper')
  })

  it('is over before the keeper signs in again, or it would end that sign-in too', async () => {
    let finish = () => {}
    const page = await openPage({ isKeeper: { data: true, error: null } })
    page.signOut.mockReturnValueOnce(new Promise((done) => (finish = () => done({ error: null }))))
    vi.useFakeTimers()
    const locked = page.signOutKeeper()
    await vi.advanceTimersByTimeAsync(1000)
    await locked
    const back = page.signInKeeper('me@example.test', 'secret')
    await vi.advanceTimersByTimeAsync(5000)
    expect(page.signIn).not.toHaveBeenCalled()
    finish()
    expect(await back).toBe('welcome')
  })

  it('is heard in the other tabs', async () => {
    const tab = new EventTarget()
    vi.stubGlobal('window', tab)
    const page = await openPage({})
    const left = vi.fn()
    const stop = page.onKeeperLeft(left)
    const change = (key: string | null, newValue: string | null) =>
      tab.dispatchEvent(Object.assign(new Event('storage'), { key, newValue }))
    change('something-else', null)
    change('keeper', 'a renewed sign-in')
    expect(left).not.toHaveBeenCalled()
    change('keeper', null)
    expect(left).toHaveBeenCalledTimes(1)
    stop()
    change('keeper', null)
    expect(left).toHaveBeenCalledTimes(1)
  })
})

describe('reading the tags', () => {
  it('does not even ask while nobody is signed in', async () => {
    const page = await openPage({ session: null })
    expect(await page.readTags()).toBeNull()
    expect(page.rpc).not.toHaveBeenCalled()
  })

  it('gives nothing to an account that is no longer the keeper', async () => {
    const page = await openPage({ session: {}, tags: { data: null, error: { code: 'QG003' } } })
    expect(await page.readTags()).toBeNull()
  })
})
