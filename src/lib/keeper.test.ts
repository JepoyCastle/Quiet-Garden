import { afterEach, describe, expect, it, vi } from 'vitest'

interface Line {
  signIn?: { error: { code?: string } | null }
  isKeeper?: { data: unknown; error: unknown }
  tags?: { data: unknown; error: unknown }
  session?: object | null
}

/** Loads the module with a pretend line to Supabase that gives these answers. */
async function openPage(line: Line | null) {
  vi.resetModules()
  const signOut = vi.fn(async () => ({ error: null }))
  const signIn = vi.fn(async (_with: object) => line?.signIn ?? { error: null })
  const rpc = vi.fn(async (name: string) => (name === 'is_keeper' ? line?.isKeeper : line?.tags))
  const auth = {
    signInWithPassword: signIn,
    signOut,
    getSession: async () => ({ data: { session: line?.session ?? null } }),
  }
  vi.doMock('./supabase.ts', () => ({ keeperLine: line && { auth, rpc } }))
  return { ...(await import('./keeper.ts')), signIn, signOut, rpc }
}

afterEach(() => {
  vi.doUnmock('./supabase.ts')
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
