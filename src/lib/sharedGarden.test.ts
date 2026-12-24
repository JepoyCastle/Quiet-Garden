import { PGlite } from '@electric-sql/pglite'
import { AuthRetryableFetchError } from '@supabase/supabase-js'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import schema from '../../supabase/schema.sql?raw'
import { DAY_MS, waterPlant } from './gardenRules.ts'
import { bandsNeeded, slotCount } from './slots.ts'
import type { GardenStorage } from './storage.ts'
import type { Plant } from './types.ts'

/**
 * The shared garden as a whole: the app's own storage code on top of the real supabase/schema.sql,
 * in a small Postgres that runs inside the test. What the page promises about private notes is
 * only true if these pass.
 */

/** What a Supabase project brings along, as far as the schema counts on it. */
const SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
  create publication supabase_realtime;
`

let db: PGlite

interface Answer {
  data: unknown
  /** The API passes on what Postgres says, details and all. */
  error: { code: string; message: string; details: string | null } | null
}

/** One request to the API: a role, an account or none, and one statement. */
async function ask(account: string | null, sql: string, values: unknown[] = []): Promise<Answer> {
  try {
    const rows = await db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claims', $1, true)`, [account ?? ''])
      await tx.exec(`set local role ${account ? 'authenticated' : 'anon'}`)
      return (await tx.query(sql, values)).rows
    })
    return { data: rows, error: null }
  } catch (error) {
    const { code, message, detail } = error as { code: string; message: string; detail?: string }
    return { data: null, error: { code, message, details: detail ?? null } }
  }
}

async function newAccount(email: string | null = null): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    'insert into auth.users (email) values ($1) returning id',
    [email],
  )
  return rows[0]!.id
}

interface Trouble {
  /** The browser has no room left for anything new. */
  full?: boolean
  /** Nobody gets an account just now. */
  gateShut?: boolean
  /** There is an account, but it cannot be renewed just now. */
  outOfReach?: boolean
  /** The next request with this name is lost. */
  loses?: string
  /** The sign-in has run out without the browser knowing. */
  ranOut?: boolean
}

/** Just enough of the Supabase client for one browser. The account survives a reload. */
function line(saved: Map<string, string>, slot: string, trouble: Trouble) {
  const account = () => saved.get(slot) ?? null
  return {
    auth: {
      refreshSession: async () => {
        trouble.ranOut = false
        return { error: null }
      },
      getSession: async () => {
        const error = trouble.outOfReach ? new AuthRetryableFetchError('Not now', 503) : null
        return { data: { session: error ? null : account() && {} }, error }
      },
      signInAnonymously: async () => {
        if (trouble.gateShut) return { error: { status: 429 } }
        saved.set(slot, await newAccount())
        return { error: null }
      },
      signInWithPassword: async ({ email }: { email: string }) => {
        const { rows } = await db.query<{ id: string }>('select id from auth.users where email = $1', [email])
        if (!rows[0]) return { error: { code: 'invalid_credentials' } }
        saved.set(slot, rows[0].id)
        return { error: null }
      },
      signOut: async () => {
        saved.delete(slot)
        return { error: null }
      },
    },
    rpc: async (name: string, args: Record<string, unknown> = {}) => {
      if (trouble.loses === name) {
        trouble.loses = undefined
        return { data: null, error: { code: '', message: 'Failed to fetch' }, status: 0 }
      }
      if (trouble.ranOut && account()) {
        return { data: null, error: { code: 'PGRST303', message: 'JWT expired' }, status: 401 }
      }
      const names = Object.keys(args).map((key, index) => `${key} => $${index + 1}`)
      const answer = await ask(account(), `select ${name}(${names.join()}) as v`, Object.values(args))
      const data = (answer.data as { v: unknown }[] | null)?.[0]?.v ?? null
      return { ...answer, data, status: answer.error ? 400 : 200 }
    },
    from: (table: string) => ({
      select: (columns: string) => ({
        maybeSingle: async () => {
          const answer = await ask(account(), `select ${columns} from ${table}`)
          return { ...answer, data: (answer.data as unknown[] | null)?.[0] ?? null }
        },
      }),
    }),
  }
}

type Browser = Awaited<ReturnType<typeof openBrowser>>

/** Opens the page in a browser. Pass what an earlier visit saved to come back to it. */
async function openBrowser(saved = new Map<string, string>(), trouble: Trouble = {}) {
  // Every browser in these tests shares one global localStorage slot, so each puts its own there.
  const comeForward = () =>
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (trouble.full && !saved.has(key)) throw new Error('QuotaExceededError')
        saved.set(key, value)
      },
      removeItem: (key: string) => void saved.delete(key),
    })
  vi.resetModules()
  comeForward()
  const visitor = line(saved, 'account', trouble)
  const keeperTrouble: Trouble = {}
  const keeperLine = line(saved, 'keeper', keeperTrouble)
  vi.doMock('./supabase.ts', () => ({
    supabase: visitor,
    keeperLine,
    KEEPER_KEY: 'keeper',
    isSupabaseConfigured: () => true,
  }))
  const { createGardenStorage } = await import('./storage.ts')
  const device = await import('./device.ts')
  const keeper = await import('./keeper.ts')
  const me = device.currentVisitor(device.loadDevice())
  const storage: GardenStorage = createGardenStorage()
  const load = () => {
    comeForward()
    return storage.load(Date.now())
  }
  return { saved, trouble, keeperTrouble, me, storage, keeper, load, hasAccount: () => saved.has('account') }
}

let nextSlot = 0
function seedOf(browser: Browser, fields: Partial<Plant> = {}): Plant {
  nextSlot += 1
  return {
    id: `plant-${crypto.randomUUID()}`,
    zoneId: 'lawn',
    slotIndex: nextSlot,
    ownerKey: browser.me.ownerKey,
    ownerName: 'Maya',
    type: 'fern',
    note: 'for the keeper only',
    stage: 0,
    plantedAt: Date.now(),
    lastGrewAt: null,
    growthBanked: false,
    lastWateredAt: null,
    lastWateredByKey: null,
    lastWateredByName: null,
    ...fields,
  }
}

/** A plant from before visitors had accounts, put there the way the old page did. */
async function oldPlant(ownerKey: string, note: string): Promise<string> {
  nextSlot += 1
  const id = `plant-${crypto.randomUUID()}`
  await db.query(
    `insert into plants (id, zone_id, slot_index, owner_key, owner_name, type, note, planted_at)
     values ($1, 'lawn', $2, $3, 'Theo', 'daisy', $4, 1)`,
    [id, nextSlot, ownerKey, note],
  )
  return id
}

/** The tables whose changes Supabase sends to everyone who is listening. */
async function broadcastTables(): Promise<string[]> {
  const { rows } = await db.query<{ tablename: string }>(
    `select tablename from pg_publication_tables where pubname = 'supabase_realtime'`,
  )
  return rows.map(({ tablename }) => tablename)
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(SUPABASE)
  await db.exec(schema)
}, 60_000)

beforeEach(async () => {
  await db.exec('delete from plants; delete from keepers; delete from auth.users')
  nextSlot = 0
})

afterEach(() => {
  vi.doUnmock('./supabase.ts')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('what a stranger can get at', () => {
  it('shows every plant, without names, notes or keys', async () => {
    const maya = await openBrowser()
    await maya.storage.addPlant(seedOf(maya))
    const stranger = await openBrowser()
    const { plants, asKeeper } = await stranger.load()
    expect(plants).toHaveLength(1)
    expect(plants[0]).toMatchObject({ type: 'fern', ownerName: '', note: '' })
    expect(plants[0]!.ownerKey).not.toBe(stranger.me.ownerKey)
    expect(asKeeper).toBe(false)

    const { data } = await ask(null, 'select garden_view()')
    expect(JSON.stringify(data)).not.toMatch(/Maya|keeper only|owner_key/)
    expect(JSON.stringify(data)).not.toContain(maya.saved.get('account'))
  })

  it('keeps the tables shut, with an account and without', async () => {
    const maya = await openBrowser()
    await maya.storage.addPlant(seedOf(maya))
    const before = (await db.query('select * from plants')).rows
    for (const account of [null, await newAccount()]) {
      for (const attempt of [
        'select id from plants',
        'select note from plants',
        `update plants set note = ''`,
        'delete from plants',
        `insert into plants (id) values ('x')`,
        'select * from keepers',
        `insert into keepers select id from auth.users`,
        'update garden_pulse set beats = 0',
        'update weather set raining = true',
        'select after_a_drink(null, 1)',
      ]) {
        expect((await ask(account, attempt)).error?.code, attempt).toBe('42501')
      }
    }
    const tags = 'select keeper_tags()'
    expect((await ask(null, tags)).error?.code).toBe('42501')
    expect((await ask(await newAccount(), tags)).error?.code).toBe('QG003')
    expect((await db.query('select * from plants')).rows).toEqual(before)
  })

  it('cannot water, change or remove the plant of someone else', async () => {
    const maya = await openBrowser()
    const seed = seedOf(maya)
    await maya.storage.addPlant(seed)
    const before = (await db.query('select * from plants')).rows

    const stranger = await openBrowser()
    await stranger.storage.addPlant(seedOf(stranger, { ownerName: 'Sam' }))
    const pretending = { ...seed, ownerKey: stranger.me.ownerKey }
    const { me } = stranger
    await expect(stranger.storage.waterPlant(pretending, Date.now(), me)).rejects.toBeTruthy()
    await expect(stranger.storage.saveNote(seed.id, 'mine now')).rejects.toBeTruthy()
    await stranger.storage.removePlant(seed.id)
    expect((await db.query('select * from plants where id = $1', [seed.id])).rows).toEqual(before)
  })

  it('learns nothing from an error message', async () => {
    const maya = await openBrowser()
    const id = await oldPlant(maya.me.ownerKey, 'mine')
    // Somebody else watered it, back when that was allowed.
    await db.query(
      `update plants set last_watered_by_key = 'visitor-secret', last_watered_by_name = 'Theo'`,
    )
    await maya.load()
    const account = maya.saved.get('account')!
    for (const note of [null, 'x'.repeat(81)]) {
      const { error } = await ask(account, 'select edit_note($1, $2)', [id, note])
      expect(error).toMatchObject({ code: '23514', details: null })
      expect(error?.message).not.toMatch(/visitor-|Theo/)
    }
    // Eighty is fine, however wide the letters and with spaces around them.
    const longest = '🌻'.repeat(80)
    await ask(account, 'select edit_note($1, $2)', [id, `  ${longest} `])
    expect((await maya.load()).plants[0]?.note).toBe(longest)
  })

  it('cannot push the edge of a zone away from everyone', async () => {
    const accounts = [await newAccount(), await newAccount()]
    const plantSeed = (account: string, id: string, place: number) =>
      ask(account, `select plant_seed($1, 'lawn', $2, 'fern', 'Sam', '')`, [id, place])
    // Two people who plant as far out as they can, remove what is nearest, and begin again.
    let far = 0
    for (let round = 0; round < 12; round += 1) {
      for (const account of accounts) {
        const id = `plant-${crypto.randomUUID()}`
        for (let place = 60; place >= 0; place -= 1) {
          if ((await plantSeed(account, id, place)).error) continue
          far = Math.max(far, place)
          break
        }
        const { rows } = await db.query<{ id: string }>(
          'select id from plants where owner_key = $1 order by slot_index limit 1',
          [account],
        )
        await ask(account, 'select remove_plant($1)', [rows[0]!.id])
      }
    }
    expect(far).toBe(17)
  })

  it('leaves room to plant even if there is a plant a mile away', async () => {
    const id = await oldPlant('visitor-a', '')
    await db.query('update plants set slot_index = 2147483647 where id = $1', [id])
    const maya = await openBrowser()
    await maya.storage.addPlant(seedOf(maya, { slotIndex: 0 }))
    expect((await maya.load()).plants).toHaveLength(2)
  })

  it('hears that something changed, and never what', async () => {
    expect(await broadcastTables()).toEqual(['garden_pulse'])
    const beats = async () => (await db.query<{ beats: number }>('select beats from garden_pulse')).rows[0]!.beats
    const maya = await openBrowser()
    const start = await beats()
    await maya.storage.addPlant(seedOf(maya))
    expect(await beats()).toBe(start + 1)
  })
})

describe('the visitor\'s own plants', () => {
  it('needs an account only to plant, and remembers it', async () => {
    const maya = await openBrowser()
    await maya.load()
    expect(maya.hasAccount()).toBe(false)
    await maya.storage.addPlant(seedOf(maya))
    expect(maya.hasAccount()).toBe(true)

    const later = await openBrowser(maya.saved)
    const [plant] = (await later.load()).plants
    expect(plant).toMatchObject({
      ownerKey: later.me.ownerKey,
      ownerName: 'Maya',
      note: 'for the keeper only',
    })
  })

  it('can be watered, written on and removed', async () => {
    const maya = await openBrowser()
    const seed = seedOf(maya)
    await maya.storage.addPlant(seed)
    await maya.storage.waterPlant(seed, Date.now(), maya.me)
    await maya.storage.saveNote(seed.id, 'hello')
    const [plant] = (await maya.load()).plants
    expect(plant).toMatchObject({ stage: 1, note: 'hello', lastWateredByKey: maya.me.ownerKey })
    expect(Math.abs(plant!.lastWateredAt! - Date.now())).toBeLessThan(60_000)
    await maya.storage.removePlant(seed.id)
    expect((await maya.load()).plants).toEqual([])
  })

  it('are never shown as somebody else\'s while the account is out of reach', async () => {
    const maya = await openBrowser()
    await maya.storage.addPlant(seedOf(maya))
    maya.trouble.outOfReach = true
    await expect(maya.load()).rejects.toBeTruthy()
    // Nor does she get a second account, which would not own the first plant.
    const before = maya.saved.get('account')
    await expect(maya.storage.addPlant(seedOf(maya))).rejects.toBeTruthy()
    expect(maya.saved.get('account')).toBe(before)
    maya.trouble.outOfReach = false
    expect((await maya.load()).plants[0]?.ownerKey).toBe(maya.me.ownerKey)
  })

  it('open again once a sign-in that ran out unnoticed has been renewed', async () => {
    const maya = await openBrowser()
    await maya.storage.addPlant(seedOf(maya))
    // On the first visit the question about old plants is turned away, later the garden itself.
    for (let visit = 0; visit < 2; visit += 1) {
      maya.trouble.ranOut = true
      await expect(maya.load()).rejects.toMatchObject({ code: 'PGRST303' })
      expect((await maya.load()).plants[0]?.ownerKey).toBe(maya.me.ownerKey)
    }
  })

  it('are not planted if this browser has no room to remember whose they are', async () => {
    const maya = await openBrowser(undefined, { full: true })
    await expect(maya.storage.addPlant(seedOf(maya))).rejects.toThrow(/no room left/)
    expect((await maya.load()).plants).toEqual([])
    maya.trouble.full = false
    await maya.storage.addPlant(seedOf(maya))
    expect((await maya.load()).plants[0]?.ownerKey).toBe(maya.me.ownerKey)
  })

  it('stops at two, and at a place that is taken', async () => {
    const maya = await openBrowser()
    await maya.storage.addPlant(seedOf(maya, { slotIndex: 1 }))
    await maya.storage.addPlant(seedOf(maya, { slotIndex: 2 }))
    await expect(maya.storage.addPlant(seedOf(maya))).rejects.toThrow(/already have two plants/)
    const sam = await openBrowser()
    await expect(sam.storage.addPlant(seedOf(sam, { slotIndex: 1 }))).rejects.toThrow(/planted here/)
    await expect(sam.storage.addPlant(seedOf(sam, { slotIndex: 900 }))).rejects.toThrow(/that far/)
  })
})

describe('plants from before there were accounts', () => {
  it('go back to the browser that planted them, once', async () => {
    const maya = await openBrowser()
    const id = await oldPlant(maya.me.ownerKey, 'an old note')
    await oldPlant('visitor-somebody-else', 'not hers')

    const { plants } = await maya.load()
    expect(plants.map((plant) => plant.note).sort()).toEqual(['', 'an old note'])
    expect(plants.find((plant) => plant.id === id)?.ownerKey).toBe(maya.me.ownerKey)

    // Someone who copied the old key comes too late.
    const thief = await newAccount()
    const claim = await ask(thief, 'select claim_plants($1) as n', [[maya.me.ownerKey]])
    expect(claim.data).toEqual([{ n: 0 }])
    // And the id of an account is not a key, even if someone found it out.
    const again = await ask(thief, 'select claim_plants($1) as n', [[maya.saved.get('account')]])
    expect(again.data).toEqual([{ n: 0 }])
  })

  it('are the visitor\'s own in every answer, also when two are on their way', async () => {
    const maya = await openBrowser()
    await oldPlant(maya.me.ownerKey, 'an old note')
    for (const { plants } of await Promise.all([maya.load(), maya.load()])) {
      expect(plants[0]).toMatchObject({ ownerKey: maya.me.ownerKey, note: 'an old note' })
    }
  })

  it('are never shown as somebody else\'s because one request got lost', async () => {
    const maya = await openBrowser(undefined, { loses: 'plants_waiting' })
    await oldPlant(maya.me.ownerKey, 'an old note')
    await expect(maya.load()).rejects.toBeTruthy()
    expect((await maya.load()).plants[0]?.note).toBe('an old note')
  })

  it('stay where they are until there is an account for them, and then come back', async () => {
    const maya = await openBrowser(undefined, { gateShut: true })
    await oldPlant(maya.me.ownerKey, 'an old note')
    expect(await maya.load()).toMatchObject({ plantsWaiting: true, plants: [{ note: '' }] })
    maya.trouble.gateShut = false
    const later = Date.now() + 61_000
    vi.spyOn(Date, 'now').mockReturnValue(later)
    expect(await maya.load()).toMatchObject({
      plantsWaiting: false,
      plants: [{ note: 'an old note' }],
    })
  })

  it('keep the old key as long as this browser cannot save a new one', async () => {
    const saved = new Map<string, string>()
    const { me } = await openBrowser(saved)
    await oldPlant(me.ownerKey, 'an old note')
    const full = await openBrowser(saved, { full: true })
    expect(await full.load()).toMatchObject({ plantsWaiting: true })
    expect(full.hasAccount()).toBe(false)
    const later = await openBrowser(saved)
    expect((await later.load()).plants[0]?.note).toBe('an old note')
  })

  it('does not make an account for a visitor who has none waiting', async () => {
    const sam = await openBrowser()
    await oldPlant('visitor-somebody-else', '')
    await sam.load()
    expect(sam.hasAccount()).toBe(false)
  })

  it('survive running the schema again, note and all', async () => {
    await oldPlant('visitor-a', 'keep me')
    const before = (await db.query('select * from plants')).rows
    // The way it was: open to everyone.
    await db.exec(`
      grant all on plants to anon, authenticated;
      create policy "try-out" on plants for all to anon, authenticated using (true) with check (true);
      alter publication supabase_realtime add table plants;
    `)
    expect((await ask(null, 'select note from plants')).error).toBeNull()
    await db.exec(schema)
    expect((await db.query('select * from plants')).rows).toEqual(before)
    expect((await ask(null, 'select note from plants')).error?.code).toBe('42501')
    expect(await broadcastTables()).toEqual(['garden_pulse'])
  })
})

describe('the schema', () => {
  // Supabase loads "safeupdate" for everything that comes in through the API, and that refuses to
  // change or empty a whole table. The Postgres in this test does not have it, so look instead.
  it('never changes a table without saying which rows', async () => {
    const { rows } = await db.query<{ proname: string; prosrc: string }>(
      `select proname, prosrc from pg_proc where pronamespace = 'public'::regnamespace`,
    )
    const changes = rows.flatMap(({ proname, prosrc }) =>
      prosrc
        .replace(/--.*/g, '')
        .split(';')
        .filter((statement) => /\b(update|delete\s+from)\s+public\./i.test(statement))
        .map((statement) => ({ proname, statement })),
    )
    expect(changes.length).toBeGreaterThanOrEqual(5)
    for (const { proname, statement } of changes) expect(statement, proname).toMatch(/\bwhere\b/i)
  })

  it('accepts every place that the page offers', async () => {
    const visitors: string[] = []
    let next = 0
    // Fills a zone the way the page shows it: always the last place it offers.
    for (const zone of ['lawn', 'pond'] as const) {
      const taken: number[] = []
      for (let count = 0; count < 45; count += 1) {
        const offered = slotCount(zone, bandsNeeded(zone, taken))
        const place = [...Array(offered).keys()].reverse().find((slot) => !taken.includes(slot))!
        if (next % 2 === 0) visitors.push(await newAccount())
        next += 1
        const { error } = await ask(
          visitors.at(-1)!,
          `select plant_seed($1, $2, $3, 'fern', 'Sam', '')`,
          [`plant-${crypto.randomUUID()}`, zone, place],
        )
        expect(error, `${zone} ${place} of ${offered}`).toBeNull()
        taken.push(place)
      }
    }
  })
})

describe('one plant in place of another', () => {
  it('fits where the visitor chose to have it before the first one went', async () => {
    const maya = await openBrowser()
    const first = seedOf(maya, { zoneId: 'pond', slotIndex: 0 })
    await maya.storage.addPlant(first)
    for (let place = 1; place < 15; place += 1) {
      const id = await oldPlant('visitor-a', '')
      await db.query(`update plants set zone_id = 'pond', slot_index = $2 where id = $1`, [id, place])
    }
    const taken = [...Array(15).keys()]
    const last = slotCount('pond', bandsNeeded('pond', taken)) - 1
    await maya.storage.removePlant(first.id)
    await maya.storage.addPlant(seedOf(maya, { zoneId: 'pond', slotIndex: last }))
    expect((await maya.load()).plants).toHaveLength(15)
  })
})

describe('the keeper', () => {
  it('reads every tag after signing in, and none after signing out', async () => {
    const maya = await openBrowser()
    const seed = seedOf(maya)
    await maya.storage.addPlant(seed)
    const id = await newAccount('keeper@example.test')

    const browser = await openBrowser()
    const own = seedOf(browser, { ownerName: 'Jo', note: '' })
    await browser.storage.addPlant(own)
    expect(await browser.keeper.signInKeeper('keeper@example.test', 'x')).toBe('not-the-keeper')
    expect((await browser.load()).asKeeper).toBe(false)

    await db.query('insert into keepers values ($1)', [id])
    expect(await browser.keeper.signInKeeper('keeper@example.test', 'x')).toBe('welcome')
    const garden = await browser.load()
    expect(garden.asKeeper).toBe(true)
    const tag = garden.plants.find((plant) => plant.id === seed.id)!
    expect(tag).toMatchObject({ ownerName: 'Maya', note: 'for the keeper only' })
    // Their own plant is still theirs: being the keeper does not replace being a visitor.
    const mine = garden.plants.find((plant) => plant.id === own.id)
    expect(mine?.ownerKey).toBe(browser.me.ownerKey)

    await browser.storage.waterPlant(tag, Date.now(), browser.me)
    const watered = (await browser.load()).plants.find((plant) => plant.id === seed.id)
    expect(watered).toMatchObject({ stage: 1, lastWateredByKey: browser.me.ownerKey })

    browser.keeperTrouble.ranOut = true
    await expect(browser.load()).rejects.toMatchObject({ code: 'PGRST303' })
    expect((await browser.load()).asKeeper).toBe(true)

    await browser.keeper.signOutKeeper()
    const after = await browser.load()
    expect(after.asKeeper).toBe(false)
    expect(JSON.stringify(after.plants)).not.toMatch(/Maya|keeper only/)
  })
})

describe('a drink', () => {
  it('does the same in the database as in the app', async () => {
    const now = 1_800_000_000_000
    // Around every edge that matters: just before, on and after the cooldown, and the odd ones.
    const waits = [-DAY_MS, 0, 1, DAY_MS - 1, DAY_MS, DAY_MS + 1, 2 * DAY_MS - 1, 2 * DAY_MS, 9 * DAY_MS]
    const base = seedOf(await openBrowser(), { slotIndex: 0, note: '' })
    const cases: Plant[] = []
    for (const stage of [0, 1, 2, 3] as const) {
      for (const growthBanked of [false, true]) {
        for (const lastGrewAt of [null, ...waits.map((wait) => now - wait)]) {
          cases.push({ ...base, id: `case-${cases.length}`, stage, growthBanked, lastGrewAt })
        }
      }
    }
    const rows = cases.map(({ id, stage, lastGrewAt, growthBanked }) => {
      return { id, stage, last_grew_at: lastGrewAt, growth_banked: growthBanked }
    })
    const { rows: drunk } = await db.query<{ after: Record<string, unknown> }>(
      `select to_jsonb(after_a_drink(plant, $2)) as after
       from jsonb_populate_recordset(null::plants, $1) as plant`,
      [JSON.stringify(rows), now],
    )
    const byId = new Map(drunk.map(({ after }) => [after.id, after]))
    expect(byId.size).toBe(cases.length)
    for (const plant of cases) {
      const expected = waterPlant(plant, now, { ownerKey: 'me', name: 'me' })
      expect(byId.get(plant.id), JSON.stringify(plant)).toMatchObject({
        stage: expected.stage,
        last_grew_at: expected.lastGrewAt,
        growth_banked: expected.growthBanked,
        last_watered_at: expected.lastWateredAt,
      })
    }
  })
})
