import type { SupabaseClient } from '@supabase/supabase-js'
import { isSignedIn, NoRoomError, renewIfTurnedAway, signInVisitor } from './account.ts'
import { currentVisitor, listVisitors, loadDevice, newKey } from './device.ts'
import { waterPlant } from './gardenRules.ts'
import { readTags } from './keeper.ts'
import type { KeeperTag } from './keeper.ts'
import { inTurn, onExternalChange, readSaved, trySave } from './localStore.ts'
import { readRows } from './savedRows.ts'
import type { ReadResult } from './savedRows.ts'
import { slotKey } from './slots.ts'
import { isSupabaseConfigured, keeperLine, supabase } from './supabase.ts'
import type { GardenSnapshot, Plant, PlantChange, Waterer, Weather } from './types.ts'

/**
 * The one door between the app and wherever the garden is kept.
 *
 * With `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` the garden is shared through
 * Supabase. Without them it stays in this browser's localStorage. Another backend only has to
 * implement this interface and be returned from `createGardenStorage`.
 */
export interface GardenStorage {
  /** Everything needed to draw the garden. A new garden starts empty. */
  load(now: number): Promise<GardenSnapshot>
  /** Rejects with SpotTakenError if someone else got to the slot first. Never replaces a plant. */
  addPlant(plant: Plant): Promise<void>
  /** Gives one plant a drink. `plant` is how it looked to whoever holds the watering can. */
  waterPlant(plant: Plant, now: number, by: Waterer): Promise<void>
  /** Rejects if the note could not be written, so nobody is told that it was. */
  saveNote(id: string, note: string): Promise<void>
  /**
   * Overwrites the given fields and leaves the others as they are, because someone else may be
   * changing those. Ids that no longer exist are ignored.
   */
  savePlants(changes: PlantChange[]): Promise<void>
  /** Takes one plant out of the garden. Missing ids are ignored. */
  removePlant(id: string): Promise<void>
  /** This, `savePlants` and `reset` reach everybody's plants, so a shared garden refuses them. */
  saveWeather(weather: Weather): Promise<void>
  /** Clears every plant and leaves the beds empty. */
  reset(now: number): Promise<void>
  /** Calls back when someone else changes the garden (another tab today, realtime later). */
  subscribe(onChange: () => void): () => void
}

/** Something the garden would not do, in words for the visitor. */
export class GardenError extends Error {}

export class SpotTakenError extends GardenError {
  constructor() {
    super('Someone just planted here. Try another spot.')
    this.name = 'SpotTakenError'
  }
}

const PLANTS_KEY = 'zone-plants'
/**
 * Where the garden was kept before it had zones. Only ever read: a tab that is still open with that
 * version would not understand today's rows and would write the garden back without them.
 */
const OLD_PLANTS_KEY = 'plants'
const WEATHER_KEY = 'weather'
const CLEAR_SKY: Weather = { raining: false, lastSoakAt: null }

export class LocalGardenStorage implements GardenStorage {
  /**
   * What the browser refused to save. It lies on top of the saved garden while this page is open
   * and goes along with the next save that works. Only the changes are remembered and not the whole
   * garden, so that save does not undo what other tabs did in the meantime.
   */
  private unsavedPlants: Plant[] = []
  private readonly unsavedChanges = new Map<string, PlantChange>()
  /** Only until another tab has saved something else than what this was to replace. */
  private unsavedWeather: { weather: Weather; replaces: Weather } | null = null

  async load(_now: number): Promise<GardenSnapshot> {
    const plants = await inTurn(() => this.settle())
    const weather = this.readWeather()
    if (this.unsavedWeather) await this.saveWeather(weather)
    return { plants, weather, onlyInMemory: this.hasUnsaved() || this.unsavedWeather !== null }
  }

  async addPlant(plant: Plant): Promise<void> {
    await inTurn(() => {
      const { plants, strangers } = this.read()
      if (plants.some((other) => slotKey(other) === slotKey(plant))) throw new SpotTakenError()
      if (this.write([...plants, plant], strangers)) return
      this.unsavedPlants = [...this.unsavedPlants, plant]
    })
  }

  async waterPlant(plant: Plant, now: number, by: Waterer): Promise<void> {
    await this.savePlants([changeBetween(plant, waterPlant(plant, now, by))])
  }

  async saveNote(id: string, note: string): Promise<void> {
    await this.savePlants([{ id, note }])
  }

  async savePlants(changes: PlantChange[]): Promise<void> {
    const byId = new Map(changes.map((change) => [change.id, change]))
    await inTurn(() => {
      const { plants, strangers } = this.read()
      const next = plants.map((plant) => ({ ...plant, ...byId.get(plant.id) }))
      if (this.write(next, strangers)) return
      for (const { id } of plants) {
        const change = byId.get(id)
        if (change) this.unsavedChanges.set(id, { ...this.unsavedChanges.get(id), ...change })
      }
    })
  }

  async removePlant(id: string): Promise<void> {
    await inTurn(() => {
      const { plants, strangers } = this.read()
      const next = plants.filter((plant) => plant.id !== id)
      this.unsavedPlants = this.unsavedPlants.filter((plant) => plant.id !== id)
      this.unsavedChanges.delete(id)
      if (this.write(next, strangers)) return
    })
  }

  async saveWeather(weather: Weather): Promise<void> {
    const saved = trySave(WEATHER_KEY, weather)
    this.unsavedWeather = saved ? null : { weather, replaces: savedWeather() }
  }

  async reset(_now: number): Promise<void> {
    await inTurn(() => {
      this.clearGarden()
    })
    await this.saveWeather(CLEAR_SKY)
  }

  subscribe(onChange: () => void): () => void {
    return onExternalChange(onChange)
  }

  private read(): ReadResult & { found: boolean; asSaved: boolean } {
    const saved = savedList()
    const garden = readRows([...(saved?.rows ?? []), ...this.unsavedPlants])
    return {
      ...garden,
      plants: garden.plants.map((plant) => withLateChange(plant, this.unsavedChanges.get(plant.id))),
      found: saved !== null || this.unsavedPlants.length > 0,
      asSaved: saved?.key === PLANTS_KEY && !garden.repaired && !this.hasUnsaved(),
    }
  }

  /** Rows nobody here can read go first, so they still have their place when someone can. */
  private write(plants: Plant[], strangers: object[]): boolean {
    if (!trySave(PLANTS_KEY, [...strangers, ...plants])) return false
    this.unsavedPlants = []
    this.unsavedChanges.clear()
    return true
  }

  /**
   * Saves what was only just made up or repaired, so that a place handed out today is still the
   * same place tomorrow, and tries again to save what the browser refused before.
   */
  private settle(): Plant[] {
    const { found, plants, strangers } = this.read()
    if (!found) return this.clearGarden()
    const kept = withoutDummy(plants)
    this.write(kept, strangers)
    return kept
  }

  private clearGarden(): Plant[] {
    if (!this.write([], [])) {
      if (savedList()) throw new Error('The browser would not let go of the garden it has.')
      this.unsavedPlants = []
      this.unsavedChanges.clear()
    }
    return []
  }

  private readWeather(): Weather {
    const saved = savedWeather()
    if (this.unsavedWeather && sameWeather(this.unsavedWeather.replaces, saved)) {
      return this.unsavedWeather.weather
    }
    this.unsavedWeather = null
    return saved
  }

  private hasUnsaved(): boolean {
    return this.unsavedPlants.length > 0 || this.unsavedChanges.size > 0
  }
}

/**
 * The shared garden. Same methods as the localStorage version, so the rest of the app does not
 * care which one is in use.
 *
 * The browser cannot reach the tables. It calls the functions in supabase/schema.sql, and those
 * decide what this visitor may see and change. Names and notes only arrive for the visitor's own
 * plants, or for all of them once the keeper has signed in.
 */
export class SupabaseGardenStorage implements GardenStorage {
  /** The key this browser used before there were accounts has been handed in. */
  private keyHandedIn = readSaved(KEY_HANDED_IN) === true
  private handingIn: Promise<void> | null = null
  private plantsWaiting = false
  private nextTry = 0

  async load(_now: number): Promise<GardenSnapshot> {
    const client = requireClient()
    // Every load that starts meanwhile waits for the same answer. One that went ahead would show the
    // visitor's own plants as somebody else's.
    this.handingIn ??= this.takeBackOldPlants(client).finally(() => {
      this.handingIn = null
    })
    await this.handingIn
    // So would a garden that opens without the account, so stop here if that cannot be reached.
    await isSignedIn(client)
    const [garden, sky, tags] = await Promise.all([
      client.rpc('garden_view'),
      client.from('weather').select('raining, last_soak_at').maybeSingle(),
      readTags(),
    ])
    await renewIfTurnedAway(client, garden.status)
    if (garden.error) throw garden.error
    if (sky.error) throw sky.error
    return {
      plants: plantsFromRows(garden.data, tags),
      weather: sky.data ? weatherFromRow(sky.data) : CLEAR_SKY,
      asKeeper: tags !== null,
      plantsWaiting: this.plantsWaiting,
    }
  }

  async addPlant(plant: Plant): Promise<void> {
    const client = requireClient()
    try {
      await signInVisitor(client)
    } catch (error) {
      if (isTooManyRequests(error)) throw new GardenError(CROWD_AT_THE_GATE)
      if (error instanceof NoRoomError) throw new GardenError(NO_ROOM)
      throw error
    }
    const { error } = await client.rpc('plant_seed', {
      p_id: plant.id,
      p_zone_id: plant.zoneId,
      p_slot_index: plant.slotIndex,
      p_type: plant.type,
      p_owner_name: plant.ownerName,
      p_note: plant.note,
    })
    if (!error) return
    if (error.code === '23505') throw new SpotTakenError()
    throw REFUSALS[error.code] ? new GardenError(REFUSALS[error.code]) : error
  }

  /** The database works out what the drink does, by its own clock. */
  async waterPlant(plant: Plant, _now: number, by: Waterer): Promise<void> {
    const line = plant.ownerKey === by.ownerKey ? requireClient() : keeperLine
    if (!line) throw new Error('Only the owner and the keeper can water this plant.')
    const { error } = await line.rpc('water_plant', { p_id: plant.id, p_name: by.name })
    if (error) throw error
  }

  async saveNote(id: string, note: string): Promise<void> {
    const { data: saved, error } = await requireClient().rpc('edit_note', { p_id: id, p_note: note })
    if (error) throw error
    if (saved !== true) throw new Error('This visitor has no such plant.')
  }

  async removePlant(id: string): Promise<void> {
    const { error } = await requireClient().rpc('remove_plant', { p_id: id })
    if (error) throw error
  }

  async savePlants(): Promise<void> {
    throw new Error(NOT_FOR_ONE_VISITOR)
  }

  async saveWeather(): Promise<void> {
    throw new Error(NOT_FOR_ONE_VISITOR)
  }

  async reset(): Promise<void> {
    throw new Error(NOT_FOR_ONE_VISITOR)
  }

  subscribe(onChange: () => void): () => void {
    const client = supabase
    if (!client) return () => {}

    let timer: ReturnType<typeof setTimeout> | null = null
    const ping = () => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(onChange, 80)
    }

    // This table holds nothing but a number that goes up with every change, so what is sent to
    // everybody says that something happened, and not what.
    // A fresh name each time: channel() reuses an existing channel, and adding listeners
    // to one that has already subscribed throws.
    const channel = client
      .channel(newKey('garden'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'garden_pulse' }, ping)
      .subscribe()

    return () => {
      if (timer) clearTimeout(timer)
      void client.removeChannel(channel)
    }
  }

  /**
   * Plants from before there were accounts belong to a key this browser made up. The first time it
   * comes back it swaps that key for an account. If there is no account to be had, the garden still
   * opens and it is tried again a little later.
   */
  private async takeBackOldPlants(client: SupabaseClient): Promise<void> {
    if (this.keyHandedIn || Date.now() < this.nextTry) return
    const keys = { p_old_keys: listVisitors(loadDevice()).map(({ ownerKey }) => ownerKey) }
    const { data: waiting, error, status } = await client.rpc('plants_waiting', keys)
    await renewIfTurnedAway(client, status)
    // Without an answer the garden stays shut: nobody would know that plants are still waiting.
    if (error) throw error
    this.nextTry = Date.now() + RETRY_MS
    this.plantsWaiting = waiting === true
    if (this.plantsWaiting) {
      try {
        await signInVisitor(client)
        const claimed = await client.rpc('claim_plants', keys)
        if (claimed.error) throw claimed.error
      } catch {
        // They stay where they are and keep waiting.
        return
      }
      this.plantsWaiting = false
    }
    this.keyHandedIn = true
    trySave(KEY_HANDED_IN, true)
  }
}

const KEY_HANDED_IN = 'key-handed-in'
const RETRY_MS = 60_000
const NOT_FOR_ONE_VISITOR = 'In a shared garden no visitor can change everybody\'s plants.'
const CROWD_AT_THE_GATE = 'Many new gardeners are arriving at once. Please try again in a while.'
const NO_ROOM = 'This browser has no room left to remember which plant is yours, so none was planted.'

/** What the database says no to, by the error codes in supabase/schema.sql. */
const REFUSALS: Partial<Record<string, string>> = {
  QG002: 'You already have two plants. Remove one if you want to plant here.',
  QG004: 'The garden does not reach that far yet. Try another spot.',
}

function isTooManyRequests(error: unknown): boolean {
  return (error as { status?: unknown } | null)?.status === 429
}

/** Uses Supabase when the env keys are present, otherwise this browser's localStorage. */
export function createGardenStorage(): GardenStorage {
  return isSupabaseConfigured() ? new SupabaseGardenStorage() : new LocalGardenStorage()
}

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}

/** Sample plants and sample friends from the old demo garden. */
function isDummyPlant(plant: Plant): boolean {
  return plant.id.startsWith('sample-') || plant.ownerKey.startsWith('friend-')
}

function withoutDummy(plants: Plant[]): Plant[] {
  return plants.filter((plant) => !isDummyPlant(plant))
}

/** What garden_view gives for one plant. Name and note are null unless it is the visitor's own. */
interface SeenPlant {
  id: string
  zone_id: string
  slot_index: number
  type: string
  stage: number
  planted_at: number
  last_grew_at: number | null
  growth_banked: boolean
  last_watered_at: number | null
  mine: boolean
  watered_by_me: boolean
  owner_name: string | null
  note: string | null
}

/** The page only ever asks whether a plant is the visitor's own, so nobody else needs a key. */
const SOMEONE_ELSE = 'someone-else'

function plantsFromRows(rows: unknown, tags: KeeperTag[] | null): Plant[] {
  const me = currentVisitor(loadDevice()).ownerKey
  const tagOf = new Map(tags?.map((tag) => [tag.id, tag]))
  const seen = Array.isArray(rows) ? (rows as SeenPlant[]) : []
  return readRows(seen.map((plant) => fromSeenPlant(plant, me, tagOf.get(plant.id)))).plants
}

function fromSeenPlant(plant: SeenPlant, me: string, tag: KeeperTag | undefined): object {
  return {
    id: plant.id,
    zoneId: plant.zone_id,
    slotIndex: plant.slot_index,
    ownerKey: plant.mine ? me : SOMEONE_ELSE,
    ownerName: plant.owner_name ?? tag?.owner_name ?? '',
    type: plant.type,
    note: plant.note ?? tag?.note ?? '',
    stage: plant.stage,
    plantedAt: plant.planted_at,
    lastGrewAt: plant.last_grew_at,
    growthBanked: plant.growth_banked,
    lastWateredAt: plant.last_watered_at,
    lastWateredByKey: plant.watered_by_me || tag?.watered_by_me ? me : null,
    lastWateredByName: tag?.last_watered_by_name ?? null,
  }
}

/** PostgREST may send bigint columns as strings. */
function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return undefined
}

function weatherFromRow(row: { raining?: unknown; last_soak_at?: unknown }): Weather {
  return {
    raining: row.raining === true,
    lastSoakAt: asNumber(row.last_soak_at) ?? null,
  }
}

function savedList(): { key: string; rows: unknown[] } | null {
  for (const key of [PLANTS_KEY, OLD_PLANTS_KEY]) {
    const rows = readSaved(key)
    if (Array.isArray(rows)) return { key, rows }
  }
  return null
}

/** What to save to turn one into the other. */
export function changeBetween(before: Plant, after: Plant): PlantChange {
  const changed = Object.entries(after).filter(([name, value]) => {
    return value !== before[name as keyof Plant]
  })
  return { ...Object.fromEntries(changed), id: before.id }
}

/** If someone else has watered the plant since, what a late change says about growing is old news. */
function withLateChange(plant: Plant, change: PlantChange | undefined): Plant {
  if (!change) return plant
  if ((change.lastWateredAt ?? Infinity) >= (plant.lastWateredAt ?? 0)) return { ...plant, ...change }
  return { ...plant, note: change.note ?? plant.note }
}

function sameWeather(one: Weather, other: Weather): boolean {
  return one.raining === other.raining && one.lastSoakAt === other.lastSoakAt
}

function savedWeather(): Weather {
  const value = readSaved(WEATHER_KEY) as Partial<Weather> | undefined
  return {
    raining: value?.raining === true,
    lastSoakAt: typeof value?.lastSoakAt === 'number' ? value.lastSoakAt : null,
  }
}
