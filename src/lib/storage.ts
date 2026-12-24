import { newKey } from './device.ts'
import { inTurn, onExternalChange, readSaved, trySave } from './localStore.ts'
import { readRows } from './savedRows.ts'
import type { ReadResult } from './savedRows.ts'
import { slotKey } from './slots.ts'
import { isSupabaseConfigured, supabase } from './supabase.ts'
import type { GardenSnapshot, Plant, PlantChange, Weather } from './types.ts'

/**
 * The one door between the app and wherever the garden is kept.
 *
 * The methods are plain row operations with no growing rules inside, so another backend
 * only has to implement this interface and be returned from `createGardenStorage`.
 * With `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` the garden is shared through
 * Supabase. Without them it stays in this browser's localStorage.
 */
export interface GardenStorage {
  /** Everything needed to draw the garden. A new garden starts empty. */
  load(now: number): Promise<GardenSnapshot>
  /** Rejects with SpotTakenError if someone else got to the slot first. Never replaces a plant. */
  addPlant(plant: Plant): Promise<void>
  /**
   * Overwrites the given fields and leaves the others as they are, because someone else may be
   * changing those. Ids that no longer exist are ignored.
   */
  savePlants(changes: PlantChange[]): Promise<void>
  /** Takes one plant out of the garden. Missing ids are ignored. */
  removePlant(id: string): Promise<void>
  saveWeather(weather: Weather): Promise<void>
  /** Clears every plant and leaves the beds empty. */
  reset(now: number): Promise<void>
  /** Calls back when someone else changes the garden (another tab today, realtime later). */
  subscribe(onChange: () => void): () => void
}

export class SpotTakenError extends Error {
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
 * The shared garden. Same methods as the localStorage version, so the rest of the app
 * does not care which one is in use. ownerKey never leaves the visitor's browser except
 * as a label on the rows they plant or water.
 */
export class SupabaseGardenStorage implements GardenStorage {
  async load(_now: number): Promise<GardenSnapshot> {
    const client = requireClient()
    const [plantsResult, weatherResult] = await Promise.all([
      client.from('plants').select('*').order('planted_at'),
      client.from('weather').select('*').eq('id', true).maybeSingle(),
    ])
    if (plantsResult.error) throw plantsResult.error
    if (weatherResult.error) throw weatherResult.error

    const plants = await this.dropDummyPlants(plantsFromRows(plantsResult.data))
    const weather = weatherResult.data
      ? weatherFromRow(weatherResult.data)
      : await this.ensureWeather()
    return { plants, weather }
  }

  async addPlant(plant: Plant): Promise<void> {
    const { error } = await requireClient().from('plants').insert(toPlantRow(plant))
    if (error?.code === '23505') throw new SpotTakenError()
    if (error) throw error
  }

  /** update, not upsert: a plant that no longer exists must not come back. */
  async savePlants(changes: PlantChange[]): Promise<void> {
    const client = requireClient()
    const results = await Promise.all(
      changes.map((change) => {
        const fields = toPlantRow(change)
        delete fields.id
        return client.from('plants').update(fields).eq('id', change.id)
      }),
    )
    for (const { error } of results) if (error) throw error
  }

  async removePlant(id: string): Promise<void> {
    const { error } = await requireClient().from('plants').delete().eq('id', id)
    if (error) throw error
  }

  async saveWeather({ raining, lastSoakAt }: Weather): Promise<void> {
    const { error } = await requireClient()
      .from('weather')
      .update({ raining, last_soak_at: lastSoakAt })
      .eq('id', true)
    if (error) throw error
  }

  async reset(_now: number): Promise<void> {
    const client = requireClient()
    const cleared = await client.from('plants').delete().neq('id', '')
    if (cleared.error) throw cleared.error
    await this.saveWeather(CLEAR_SKY)
  }

  subscribe(onChange: () => void): () => void {
    const client = supabase
    if (!client) return () => {}

    let timer: ReturnType<typeof setTimeout> | null = null
    const ping = () => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(onChange, 80)
    }

    // A fresh name each time: channel() reuses an existing channel, and adding listeners
    // to one that has already subscribed throws.
    const channel = client
      .channel(newKey('garden'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'plants' }, ping)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'weather' }, ping)
      .subscribe()

    return () => {
      if (timer) clearTimeout(timer)
      void client.removeChannel(channel)
    }
  }

  private async dropDummyPlants(plants: Plant[]): Promise<Plant[]> {
    const dummy = plants.filter(isDummyPlant)
    if (dummy.length === 0) return plants
    const { error } = await requireClient()
      .from('plants')
      .delete()
      .in(
        'id',
        dummy.map((plant) => plant.id),
      )
    if (error) throw error
    return withoutDummy(plants)
  }

  private async ensureWeather(): Promise<Weather> {
    const client = requireClient()
    const inserted = await client.from('weather').insert({ id: true, raining: false, last_soak_at: null })
    if (inserted.error && inserted.error.code !== '23505') throw inserted.error
    const { data, error } = await client.from('weather').select('*').eq('id', true).maybeSingle()
    if (error) throw error
    return data ? weatherFromRow(data) : CLEAR_SKY
  }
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

interface PlantRow {
  id: string
  zone_id: string
  slot_index: number
  owner_key: string
  owner_name: string
  type: string
  note: string
  stage: number
  planted_at: number
  last_grew_at: number | null
  growth_banked: boolean
  last_watered_at: number | null
  last_watered_by_key: string | null
  last_watered_by_name: string | null
}

function plantsFromRows(rows: unknown): Plant[] {
  const mapped = (Array.isArray(rows) ? rows : []).map(fromPlantRow)
  return readRows(mapped).plants
}

function fromPlantRow(row: unknown): unknown {
  if (typeof row !== 'object' || row === null) return row
  const plant = row as Partial<PlantRow>
  return {
    id: plant.id,
    zoneId: plant.zone_id,
    slotIndex: asNumber(plant.slot_index),
    ownerKey: plant.owner_key,
    ownerName: plant.owner_name,
    type: plant.type,
    note: plant.note,
    stage: asNumber(plant.stage),
    plantedAt: asNumber(plant.planted_at),
    lastGrewAt: asNumber(plant.last_grew_at) ?? null,
    growthBanked: plant.growth_banked === true,
    lastWateredAt: asNumber(plant.last_watered_at) ?? null,
    lastWateredByKey: plant.last_watered_by_key ?? null,
    lastWateredByName: plant.last_watered_by_name ?? null,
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

function toPlantRow(plant: PlantChange): Partial<PlantRow> & { id?: string } {
  const row: Partial<PlantRow> & { id?: string } = { id: plant.id }
  if (plant.zoneId !== undefined) row.zone_id = plant.zoneId
  if (plant.slotIndex !== undefined) row.slot_index = plant.slotIndex
  if (plant.ownerKey !== undefined) row.owner_key = plant.ownerKey
  if (plant.ownerName !== undefined) row.owner_name = plant.ownerName
  if (plant.type !== undefined) row.type = plant.type
  if (plant.note !== undefined) row.note = plant.note
  if (plant.stage !== undefined) row.stage = plant.stage
  if (plant.plantedAt !== undefined) row.planted_at = plant.plantedAt
  if (plant.lastGrewAt !== undefined) row.last_grew_at = plant.lastGrewAt
  if (plant.growthBanked !== undefined) row.growth_banked = plant.growthBanked
  if (plant.lastWateredAt !== undefined) row.last_watered_at = plant.lastWateredAt
  if (plant.lastWateredByKey !== undefined) row.last_watered_by_key = plant.lastWateredByKey
  if (plant.lastWateredByName !== undefined) row.last_watered_by_name = plant.lastWateredByName
  return row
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
