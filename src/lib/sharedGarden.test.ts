import { PGlite } from '@electric-sql/pglite'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import schema from '../../supabase/schema.sql?raw'
import { DAY_MS, waterPlant } from './gardenRules.ts'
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
  error: { code: string; message: string } | null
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
    const { code, message } = error as { code: string; message: string }
    return { data: null, error: { code, message } }
  }
}

async function newAccount(email: string | null = null): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    'insert into auth.users (email) values ($1) returning id',
    [email],
  )
  return rows[0]!.id
}

/** Just enough of the Supabase client for one browser. The account survives a reload. */
function line(saved: Map<string, string>, slot: string) {
  const account = () => saved.get(slot) ?? null
  return {
    auth: {
      getSession: async () => ({ data: { session: account() && {} }, error: null }),
      signInAnonymously: async () => {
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
      const names = Object.keys(args).map((key, index) => `${key} => $${index + 1}`)
      const answer = await ask(account(), `select ${name}(${names.join()}) as v`, Object.values(args))
      return { ...answer, data: (answer.data as { v: unknown }[] | null)?.[0]?.v ?? null }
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
async function openBrowser(saved = new Map<string, string>()) {
  vi.resetModules()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  })
  const [visitor, keeperLine] = [line(saved, 'account'), line(saved, 'keeper')]
  vi.doMock('./supabase.ts', () => ({
    supabase: visitor,
    keeperLine,
    isSupabaseConfigured: () => true,
  }))
  const { createGardenStorage } = await import('./storage.ts')
  const device = await import('./device.ts')
  const keeper = await import('./keeper.ts')
  const me = device.currentVisitor(device.loadDevice())
  const storage: GardenStorage = createGardenStorage()
  const load = () => {
    // Every browser in these tests shares one global localStorage slot, so put this one's back.
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
    })
    return storage.load(Date.now())
  }
  return { saved, me, storage, keeper, load, hasAccount: () => saved.has('account') }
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
