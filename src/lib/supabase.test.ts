import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * The real Supabase client, set up the way the page does it, with a pretend server. An account that
 * gets lost here takes the visitor's plants with it, and nothing can bring it back.
 */

const HOUR = 3600
const VISITOR_KEY = 'quiet-garden-visitor'

function newSession(expiresAt: number) {
  const user = { id: 'ana', aud: 'authenticated' }
  return {
    access_token: `${btoa('{}')}.${btoa('{}')}.c2ln`,
    token_type: 'bearer',
    expires_in: HOUR,
    expires_at: expiresAt,
    refresh_token: 'renew-me',
    user,
  }
}

type Reply = () => Response | Promise<Response>

/** Opens the page with what the browser saved before. `reply` answers every request. */
async function openPage(saved: Map<string, string>, reply: Reply, room = { left: true }) {
  vi.resetModules()
  vi.useFakeTimers({ now: Date.now() })
  vi.stubEnv('VITE_SUPABASE_URL', 'https://garden.example.test')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'a-public-key')
  const listen = { addEventListener: () => {}, removeEventListener: () => {} }
  vi.stubGlobal('window', { ...listen, location: { href: 'https://example.test/' } })
  vi.stubGlobal('document', { ...listen, visibilityState: 'visible' })
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (!room.left && !saved.has(key)) throw new Error('QuotaExceededError')
      saved.set(key, value)
    },
    removeItem: (key: string) => void saved.delete(key),
  })
  const requests = vi.fn(async (_to: unknown, _with?: RequestInit) => reply())
  vi.stubGlobal('fetch', requests)
  const { supabase, keeperLine } = await import('./supabase.ts')
  const ask = async () => {
    const asked = supabase!.auth.getSession()
    // The library keeps trying for up to half a minute.
    await vi.advanceTimersByTimeAsync(40_000)
    return asked
  }
  return { supabase: supabase!, keeperLine: keeperLine!, requests, ask }
}

const refuse = (status: number, body: object | null) => () =>
  new Response(body && JSON.stringify(body), { status })

const seconds = () => Math.floor(Date.now() / 1000)
/** What the browser of somebody who planted two hours ago has saved. */
const savedAccount = () => new Map([[VISITOR_KEY, JSON.stringify(newSession(seconds() - HOUR))]])

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('a saved account', () => {
  // Has to stay the first test in this file: the library tries out only once whether the browser
  // saves things, and keeps the answer for the tests after it.
  it('is not overlooked when the browser has no room for anything new', async () => {
    const mine = JSON.stringify(newSession(seconds() + HOUR))
    const page = await openPage(new Map([[VISITOR_KEY, mine]]), refuse(500, null), { left: false })
    expect((await page.ask()).data.session?.user.id).toBe('ana')
  })
})

describe('an account that has to be renewed', () => {
  it.each([
    ['too many people on one Wi-Fi', 429, { code: 429, error_code: 'over_request_rate_limit' }],
    ['a project over its quota', 402, { message: 'exceeded' }],
    ['a paused project', 540, null],
    ['a gateway that gives up', 544, null],
    ['a wrong or old public key', 401, { message: 'Invalid API key' }],
    ['a proxy in between', 403, null],
    ['two requests at once', 409, { error_code: 'conflict' }],
  ])('survives %s', async (_what, status, body) => {
    const saved = savedAccount()
    let reply: Reply = refuse(status, body)
    const page = await openPage(saved, () => reply())
    const { data, error } = await page.ask()
    expect(data.session).toBeNull()
    expect(error?.name).toBe('AuthRetryableFetchError')
    expect(saved.has(VISITOR_KEY)).toBe(true)

    // And is there again as soon as the server is.
    reply = () => new Response(JSON.stringify(newSession(seconds() + HOUR)))
    await vi.advanceTimersByTimeAsync(120_000)
    expect((await page.ask()).data.session?.user.id).toBe('ana')
  })

  it.each([
    [400, 'refresh_token_not_found'],
    [403, 'session_not_found'],
    [403, 'user_not_found'],
  ])('is let go when the server says it is gone (%i %s)', async (status, error_code) => {
    const saved = savedAccount()
    const page = await openPage(saved, refuse(status, { error_code }))
    expect((await page.ask()).data.session).toBeNull()
    expect(saved.has(VISITOR_KEY)).toBe(false)
  })

  it('does not wait for ever for an answer', async () => {
    const patience = new AbortController()
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(patience.signal)
    const page = await openPage(new Map(), () => new Promise(() => {}))
    page.requests.mockImplementation((_to, init) => {
      return new Promise((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('Too slow')))
      })
    })
    const asked = page.supabase.from('weather').select().then(({ error }) => error)
    await vi.advanceTimersByTimeAsync(10)
    patience.abort()
    // Nor does it ask a silent server again and again.
    await vi.advanceTimersByTimeAsync(60_000)
    expect(page.requests).toHaveBeenCalledTimes(1)
    expect(await asked).toBeTruthy()
  })

  it('goes by the clock of this device, not the server\'s', async () => {
    // The clock here is three hours slow, so the server's hour ends four hours from now.
    const saved = savedAccount()
    const ahead = 3 * HOUR
    const page = await openPage(saved, () => {
      return new Response(JSON.stringify(newSession(seconds() + ahead + HOUR)))
    })
    await page.ask()
    const { expires_at } = JSON.parse(saved.get(VISITOR_KEY)!) as { expires_at: number }
    expect(Math.abs(expires_at - seconds() - HOUR)).toBeLessThan(60)
  })
})

describe('whose account it is', () => {
  it('does not use one that the page before this one took from the address bar', async () => {
    const other = JSON.stringify(newSession(seconds() + HOUR))
    const page = await openPage(new Map([['sb-garden-auth-token', other]]), refuse(500, null))
    expect((await page.ask()).data.session).toBeNull()
    expect(page.requests).not.toHaveBeenCalled()
  })

  it('keeps the visitor and the keeper apart', async () => {
    const mine = JSON.stringify(newSession(seconds() + HOUR))
    const page = await openPage(new Map([[VISITOR_KEY, mine]]), refuse(500, null))
    expect((await page.ask()).data.session).not.toBeNull()
    expect((await page.keeperLine.auth.getSession()).data.session).toBeNull()
  })
})
