import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { describeGrowth, describeTimeAgo, waterPlant } from './gardenRules.ts'
import { nextFreeSlot, slotKey } from './slots.ts'
import { changeBetween } from './storage.ts'
import { ZONE_IDS } from './types.ts'
import type { Plant, Slot } from './types.ts'

const NOW = Date.UTC(2026, 3, 1, 8)
const INES = { ownerKey: 'me', name: 'Ines' }

let saved: Map<string, string>

/** Loads the module afresh, the way reloading the page would. */
async function openGarden() {
  vi.resetModules()
  const { LocalGardenStorage, SpotTakenError } = await import('./storage.ts')
  return { storage: new LocalGardenStorage(), SpotTakenError }
}

function fakeLocalStorage(overrides: Partial<Storage> = {}) {
  return {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
    removeItem: (key: string) => void saved.delete(key),
    clear: () => saved.clear(),
    ...overrides,
  }
}

const PLANTS_KEY = 'quiet-garden:zone-plants'
/** Where the version without zones keeps its plants. */
const OLD_PLANTS_KEY = 'quiet-garden:plants'

function savedPlants(): unknown[] {
  return JSON.parse(saved.get(PLANTS_KEY) ?? '[]')
}

function makePlant(overrides: Partial<Plant> = {}): Plant {
  return {
    id: 'plant-new',
    zoneId: 'lawn',
    slotIndex: 0,
    ownerKey: 'me',
    ownerName: 'Ines',
    type: 'fern',
    note: 'Hi',
    stage: 0,
    plantedAt: NOW,
    lastGrewAt: null,
    growthBanked: false,
    lastWateredAt: null,
    lastWateredByKey: null,
    lastWateredByName: null,
    ...overrides,
  }
}

function freeSlot(plants: Plant[]): Slot {
  return nextFreeSlot('lawn', new Set(plants.map(slotKey)))
}

beforeEach(() => {
  saved = new Map()
  vi.stubGlobal('localStorage', fakeLocalStorage())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the first visit', () => {
  it('opens an empty garden under a clear sky', async () => {
    const { storage } = await openGarden()
    const { plants, weather } = await storage.load(NOW)
    expect(plants).toEqual([])
    expect(weather).toEqual({ raining: false, lastSoakAt: null })
  })

  it('clears leftover sample plants from an older garden', async () => {
    saved.set(
      PLANTS_KEY,
      JSON.stringify([
        makePlant({ id: 'sample-1-abc', ownerKey: 'friend-june', ownerName: 'Grandma June' }),
        makePlant({ id: 'mine', slotIndex: 3 }),
      ]),
    )
    const { plants } = await (await openGarden()).storage.load(NOW)
    expect(plants).toEqual([makePlant({ id: 'mine', slotIndex: 3 })])
  })
})

describe('coming back', () => {
  it('keeps an empty garden empty', async () => {
    const first = await (await openGarden()).storage.load(NOW)
    const again = await (await openGarden()).storage.load(NOW + 1_000_000)
    expect(again).toEqual(first)
    expect(first.plants).toEqual([])
  })

  it('leaves an emptied garden empty', async () => {
    await (await openGarden()).storage.load(NOW)
    saved.set(PLANTS_KEY, '[]')
    const { plants } = await (await openGarden()).storage.load(NOW)
    expect(plants).toEqual([])
  })

  it('remembers new plants and the weather', async () => {
    const { storage } = await openGarden()
    const { plants } = await storage.load(NOW)
    const mine = makePlant(freeSlot(plants))
    await storage.addPlant(mine)
    await storage.saveWeather({ raining: true, lastSoakAt: NOW })

    const later = await (await openGarden()).storage.load(NOW)
    expect(later.plants).toEqual([...plants, mine])
    expect(later.weather).toEqual({ raining: true, lastSoakAt: NOW })
  })

  it('lets a visitor take their plant out of the garden', async () => {
    const { storage } = await openGarden()
    const mine = makePlant()
    const theirs = makePlant({ id: 'theirs', slotIndex: 1, ownerKey: 'you', ownerName: 'Theo' })
    await storage.addPlant(mine)
    await storage.addPlant(theirs)
    await storage.removePlant(mine.id)

    const later = await (await openGarden()).storage.load(NOW)
    expect(later.plants).toEqual([theirs])
  })
})

describe('a garden saved before there were zones', () => {
  /** What the app used to write: a spotId, and no zone or slot. */
  function oldRow(spotId: string, overrides: Partial<Plant> = {}) {
    const { zoneId: _zone, slotIndex: _slot, ...row } = makePlant({ id: `old-${spotId}`, ...overrides })
    return { ...row, spotId }
  }

  async function openOldGarden(rows: object[]) {
    saved.set(OLD_PLANTS_KEY, JSON.stringify(rows))
    return (await openGarden()).storage
  }

  it('moves every plant to the same place on the lawn, with everything it had', async () => {
    const rows = [oldRow('spot-01'), oldRow('spot-18', { type: 'mushroom', stage: 3, note: 'Hello' })]
    const { plants } = await (await openOldGarden(rows)).load(NOW)
    expect(plants).toEqual([
      makePlant({ id: 'old-spot-01', zoneId: 'lawn', slotIndex: 0 }),
      makePlant({ id: 'old-spot-18', zoneId: 'lawn', slotIndex: 17, type: 'mushroom', stage: 3, note: 'Hello' }),
    ])
  })

  it('saves the new places at once, so they are the same after a reload', async () => {
    const storage = await openOldGarden([oldRow('spot-07'), oldRow('spot-99'), oldRow('spot-07')])
    const first = await storage.load(NOW)
    expect(first.plants.map((plant) => plant.slotIndex)).toEqual([6, 0, 1])
    expect(savedPlants()).toEqual(first.plants)
    expect(await (await openGarden()).storage.load(NOW)).toEqual(first)
  })

  it('is not harmed by a tab that still runs the old version', async () => {
    const storage = await openOldGarden([oldRow('spot-03')])
    const first = await storage.load(NOW)
    // It cannot read the new rows, so it writes its own idea of the garden back.
    saved.set(OLD_PLANTS_KEY, '[]')
    await storage.addPlant(makePlant({ zoneId: 'pond', slotIndex: 1 }))
    expect((await storage.load(NOW)).plants).toHaveLength(first.plants.length + 1)
    expect(saved.get(OLD_PLANTS_KEY)).toBe('[]')
  })

  it('takes over an old garden that already has places in the zones', async () => {
    const mine = makePlant({ zoneId: 'orchard', slotIndex: 4 })
    const storage = await openOldGarden([mine])
    expect((await storage.load(NOW)).plants).toEqual([mine])
    expect(savedPlants()).toEqual([mine])
  })

  it('starts over empty, not with the old garden', async () => {
    const storage = await openOldGarden([oldRow('spot-03')])
    await storage.load(NOW)
    await storage.reset(NOW)
    const { plants } = await (await openGarden()).storage.load(NOW)
    expect(plants).toEqual([])
  })

  it('still guards the old places against newcomers', async () => {
    const storage = await openOldGarden([oldRow('spot-03')])
    const attempt = storage.addPlant(makePlant({ zoneId: 'lawn', slotIndex: 2 }))
    await expect(attempt).rejects.toThrow('Someone just planted here')
  })
})

describe('never losing a plant', () => {
  it('takes in 300 newcomers without moving or replacing anyone', async () => {
    const { storage } = await openGarden()
    const before = await storage.load(NOW)
    for (let count = 0; count < 300; count += 1) {
      const { plants } = await storage.load(NOW)
      const zoneId = ZONE_IDS[count % ZONE_IDS.length]!
      const slot = nextFreeSlot(zoneId, new Set(plants.map(slotKey)))
      await storage.addPlant(makePlant({ id: `plant-${count}`, ...slot }))
    }
    const { plants } = await (await openGarden()).storage.load(NOW)
    expect(plants).toHaveLength(before.plants.length + 300)
    expect(plants.slice(0, before.plants.length)).toEqual(before.plants)
    expect(new Set(plants.map(slotKey)).size).toBe(plants.length)
  })

  it('finds a place for plants that were saved on top of each other or far out of reach', async () => {
    await (await openGarden()).storage.load(NOW)
    const rows = [
      makePlant({ id: 'a', zoneId: 'pond', slotIndex: 4 }),
      makePlant({ id: 'b', zoneId: 'pond', slotIndex: 4 }),
      makePlant({ id: 'c', zoneId: 'orchard', slotIndex: 1e12 }),
      makePlant({ id: 'd', zoneId: 'orchard', slotIndex: -1 }),
      { ...makePlant({ id: 'e', type: 'orchid' }), zoneId: 'moon' },
    ]
    saved.set(PLANTS_KEY, JSON.stringify(rows))
    const { plants } = await (await openGarden()).storage.load(NOW)
    expect(plants.map((plant) => [plant.id, slotKey(plant)])).toEqual([
      ['a', 'pond:4'],
      ['b', 'pond:0'],
      ['c', 'orchard:0'],
      ['d', 'orchard:1'],
      ['e', 'pergola:0'],
    ])
  })

  it('keeps rows it cannot read, for the version of the app that can', async () => {
    await (await openGarden()).storage.load(NOW)
    const fromTheFuture = { ...makePlant({ id: 'later' }), type: 'moonflower' }
    saved.set(PLANTS_KEY, JSON.stringify([fromTheFuture, makePlant({ id: 'now', slotIndex: 3 })]))
    const { storage } = await openGarden()
    expect((await storage.load(NOW)).plants).toHaveLength(1)
    await storage.addPlant(makePlant({ id: 'new', slotIndex: 5 }))
    await storage.savePlants([makePlant({ id: 'now', slotIndex: 3, note: 'Changed' })])
    expect(savedPlants()).toContainEqual(fromTheFuture)
  })

  it('leaves such a row first in line for its place, even if someone else planted there', async () => {
    const fromTheFuture = { ...makePlant({ id: 'later' }), type: 'moonflower' }
    saved.set(PLANTS_KEY, JSON.stringify([fromTheFuture]))
    const { storage } = await openGarden()
    await storage.addPlant(makePlant({ id: 'new' }))
    expect(savedPlants()).toEqual([fromTheFuture, makePlant({ id: 'new' })])
  })

  it('keeps plants apart that were saved under the same id', async () => {
    const rows = [
      makePlant({ id: 'twin', slotIndex: 0, note: 'one' }),
      makePlant({ id: 'twin', slotIndex: 1, note: 'two' }),
      makePlant({ id: 'twin-2', slotIndex: 2, note: 'three' }),
      makePlant({ id: 'twin', slotIndex: 3, note: 'four' }),
    ]
    saved.set(PLANTS_KEY, JSON.stringify(rows))
    const { storage } = await openGarden()
    const { plants } = await storage.load(NOW)
    expect(plants.map((plant) => plant.id)).toEqual(['twin', 'twin-3', 'twin-2', 'twin-4'])
    // The way rain does it.
    await storage.savePlants(plants.map((plant) => waterPlant(plant, NOW, INES)))
    const after = await (await openGarden()).storage.load(NOW)
    expect(after.plants.map((plant) => plant.note)).toEqual(['one', 'two', 'three', 'four'])
  })
})

describe('damaged data', () => {
  it.each(['{not json', '', 'null', '42', '"plants"', '{"plants":[]}'])(
    'survives %j where the plants should be',
    async (raw) => {
      await (await openGarden()).storage.load(NOW)
      for (const key of saved.keys()) saved.set(key, raw)
      const garden = await (await openGarden()).storage.load(NOW)
      expect(Array.isArray(garden.plants)).toBe(true)
      expect(garden.weather).toEqual({ raining: false, lastSoakAt: null })
    },
  )

  it('skips malformed rows and keeps the good ones', async () => {
    const good = makePlant()
    await (await openGarden()).storage.load(NOW)
    const rows = [
      null,
      7,
      'fern',
      [],
      {},
      { ...good, id: 5 },
      { ...good, type: 'cactus' },
      { ...good, stage: 7 },
      { ...good, stage: '2' },
      { ...good, plantedAt: '2026-04-01' },
      { ...good, note: undefined },
      good,
    ]
    saved.set(PLANTS_KEY, JSON.stringify(rows))
    const { storage } = await openGarden()
    expect((await storage.load(NOW)).plants).toEqual([good])
    await storage.savePlants([{ ...good, note: 'Still here' }])
    expect((await storage.load(NOW)).plants).toEqual([{ ...good, note: 'Still here' }])
  })

  it.each([
    'lastGrewAt',
    'lastWateredAt',
    'growthBanked',
    'lastWateredByKey',
    'lastWateredByName',
  ] as const)('keeps the rules and the wording intact for a row without %s', async (missing) => {
    await (await openGarden()).storage.load(NOW)
    const row = makePlant({ stage: 1, lastGrewAt: NOW, lastWateredAt: NOW })
    saved.set(PLANTS_KEY, JSON.stringify([{ ...row, [missing]: undefined }]))
    const { plants } = await (await openGarden()).storage.load(NOW)

    // Dropping the row and repairing it are both fine; a half-valid plant is not.
    for (const plant of plants) {
      const after = [1, 2, 3].reduce((soFar) => waterPlant(soFar, NOW, INES), plant)
      expect(after.stage).toBeLessThanOrEqual(2)
      const text = `${describeGrowth(plant, NOW)} ${describeTimeAgo(plant.lastWateredAt, NOW)}`
      expect(text).not.toMatch(/NaN|undefined/)
    }
  })
})

describe('changing the garden', () => {
  it('refuses a second plant on the same spot', async () => {
    const { storage, SpotTakenError } = await openGarden()
    await storage.load(NOW)
    const first = makePlant({ id: 'plant-a', slotIndex: 0 })
    await storage.addPlant(first)
    const before = await storage.load(NOW)
    const attempt = storage.addPlant(makePlant({ id: 'plant-b', zoneId: first.zoneId, slotIndex: first.slotIndex }))
    await expect(attempt).rejects.toBeInstanceOf(SpotTakenError)
    expect(await storage.load(NOW)).toEqual(before)
  })

  it('gives the spot to only one of two people who claim it together', async () => {
    const { storage } = await openGarden()
    const { plants } = await storage.load(NOW)
    const slot = freeSlot(plants)
    const results = await Promise.allSettled([
      storage.addPlant(makePlant({ id: 'plant-a', ...slot })),
      storage.addPlant(makePlant({ id: 'plant-b', ...slot })),
    ])
    expect(results.map((result) => result.status)).toEqual(['fulfilled', 'rejected'])
    const after = await storage.load(NOW)
    expect(after.plants.filter((plant) => slotKey(plant) === slotKey(slot))).toHaveLength(1)
  })

  it('saves only the plants it is given, and does not invent missing ones', async () => {
    const { storage } = await openGarden()
    await storage.load(NOW)
    const first = makePlant({ id: 'plant-a', slotIndex: 0 })
    const second = makePlant({ id: 'plant-b', slotIndex: 1, type: 'daisy' })
    await storage.addPlant(first)
    await storage.addPlant(second)
    const changed = { ...second, note: 'A new note' }
    await storage.savePlants([changed, makePlant({ id: 'nobody' })])
    expect((await storage.load(NOW)).plants).toEqual([first, changed])
  })

  it('keeps a note that was saved while someone else was busy watering', async () => {
    const { storage } = await openGarden()
    await storage.load(NOW)
    const before = makePlant()
    await storage.addPlant(before)
    const watered = changeBetween(before, waterPlant(before, NOW, INES))
    await storage.savePlants([{ id: before.id, note: 'Hello!' }])
    await storage.savePlants([watered])
    const [after] = (await storage.load(NOW)).plants
    expect(after).toMatchObject({ note: 'Hello!', lastWateredAt: NOW, lastWateredByName: 'Ines' })
  })

  it('clears every plant and the sky on reset', async () => {
    const { storage } = await openGarden()
    await storage.load(NOW)
    await storage.addPlant(makePlant())
    await storage.saveWeather({ raining: true, lastSoakAt: NOW })
    await storage.reset(NOW)
    expect(await storage.load(NOW)).toMatchObject({
      plants: [],
      weather: { raining: false, lastSoakAt: null },
    })
  })
})

describe('hearing about changes in another tab', () => {
  function storageEvent(key: string | null): Event {
    return Object.assign(new Event('storage'), { key })
  }

  it('reacts to our own keys only, until it is unsubscribed', async () => {
    const window = new EventTarget()
    vi.stubGlobal('window', window)
    const { storage } = await openGarden()
    await storage.load(NOW)
    const onChange = vi.fn()
    const stop = storage.subscribe(onChange)

    window.dispatchEvent(storageEvent('some-other-app'))
    window.dispatchEvent(storageEvent('plants'))
    expect(onChange).not.toHaveBeenCalled()

    window.dispatchEvent(storageEvent(PLANTS_KEY))
    expect(onChange).toHaveBeenCalledTimes(1)
    // A null key means the whole storage was cleared, and ours with it.
    window.dispatchEvent(storageEvent(null))
    expect(onChange).toHaveBeenCalledTimes(2)

    stop()
    window.dispatchEvent(storageEvent(PLANTS_KEY))
    expect(onChange).toHaveBeenCalledTimes(2)
  })
})

describe('a browser that refuses to store anything', () => {
  const refuse = () => {
    throw new Error('storage is blocked')
  }

  async function expectWorkingGarden() {
    const { storage, SpotTakenError } = await openGarden()
    const { plants } = await storage.load(NOW)
    expect(plants).toEqual([])

    const mine = makePlant(freeSlot(plants))
    await storage.addPlant(mine)
    await expect(storage.addPlant({ ...mine, id: 'plant-2' })).rejects.toBeInstanceOf(SpotTakenError)
    await storage.savePlants([{ ...mine, note: 'Changed' }])
    await storage.saveWeather({ raining: true, lastSoakAt: NOW })
    expect(await storage.load(NOW)).toEqual({
      plants: [...plants, { ...mine, note: 'Changed' }],
      weather: { raining: true, lastSoakAt: NOW },
      onlyInMemory: true,
    })
    await storage.reset(NOW)
    expect((await storage.load(NOW)).plants).toEqual([])
  }

  it('works from memory when reading and writing throw', async () => {
    vi.stubGlobal('localStorage', fakeLocalStorage({ getItem: refuse, setItem: refuse }))
    await expectWorkingGarden()
  })

  it('works from memory when only writing throws', async () => {
    vi.stubGlobal('localStorage', fakeLocalStorage({ setItem: refuse }))
    await expectWorkingGarden()
  })

  it('works from memory when merely touching localStorage throws', async () => {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: refuse })
    await expectWorkingGarden()
  })
})

describe('a browser that stops saving halfway', () => {
  let full = false

  beforeEach(() => {
    full = false
    const setItem = (key: string, value: string) => {
      if (full) throw new Error('no room left')
      saved.set(key, value)
    }
    vi.stubGlobal('localStorage', fakeLocalStorage({ setItem }))
  })

  it('keeps showing what it could not save, and says so', async () => {
    const { storage } = await openGarden()
    const { plants, onlyInMemory } = await storage.load(NOW)
    expect(onlyInMemory).toBe(false)
    const mine = makePlant(freeSlot(plants))
    full = true
    await storage.addPlant(mine)
    expect(await storage.load(NOW)).toMatchObject({ plants: [...plants, mine], onlyInMemory: true })
    expect(savedPlants()).toHaveLength(plants.length)
  })

  it('saves it as soon as that works again', async () => {
    const { storage } = await openGarden()
    const { plants } = await storage.load(NOW)
    const mine = makePlant(freeSlot(plants))
    full = true
    await storage.addPlant(mine)
    await storage.savePlants([{ ...mine, note: 'Changed' }])
    full = false
    expect((await storage.load(NOW)).onlyInMemory).toBe(false)
    expect(savedPlants()).toEqual([...plants, { ...mine, note: 'Changed' }])
  })

  it('does not undo what another tab saved in the meantime', async () => {
    const here = (await openGarden()).storage
    await here.load(NOW)
    const first = makePlant({ id: 'first', slotIndex: 0 })
    await here.addPlant(first)
    const { plants } = await here.load(NOW)
    const there = (await openGarden()).storage

    const mine = makePlant(freeSlot(plants))
    full = true
    await here.addPlant(mine)
    await here.savePlants(plants.map(({ id }) => ({ id, lastWateredByName: 'the rain' })))

    full = false
    // The other tab does not know about mine, so it may well pick the same place.
    const theirs = makePlant({ id: 'theirs', ...freeSlot(plants) })
    await there.addPlant(theirs)
    await there.savePlants([{ id: first.id, note: 'From the other tab' }])

    const after = (await here.load(NOW)).plants
    expect(after).toHaveLength(plants.length + 2)
    expect(after.find((plant) => plant.id === 'theirs')).toEqual(theirs)
    expect(slotKey(after.find((plant) => plant.id === mine.id)!)).not.toBe(slotKey(theirs))
    expect(after.find((plant) => plant.id === first.id)).toMatchObject({
      note: 'From the other tab',
      lastWateredByName: 'the rain',
    })
    expect(savedPlants()).toEqual(after)
  })

  it('does not bring back plants after another tab started over', async () => {
    const here = (await openGarden()).storage
    const { plants } = await here.load(NOW)
    const gone = makePlant({ id: 'gone', ...freeSlot(plants) })
    await here.addPlant(gone)
    full = true
    await here.savePlants([{ ...gone, note: 'Changed' }])
    full = false
    await (await openGarden()).storage.reset(NOW)
    expect((await here.load(NOW)).plants).toEqual(plants)
  })

  it('leaves an emptied garden empty after a late save', async () => {
    const here = (await openGarden()).storage
    await here.load(NOW)
    const mine = makePlant()
    await here.addPlant(mine)
    full = true
    await here.savePlants([{ id: mine.id, stage: 3, lastWateredAt: NOW }])
    full = false
    await (await openGarden()).storage.reset(NOW + 1000)
    const fresh = await (await openGarden()).storage.load(NOW + 1000)
    expect(await here.load(NOW + 1000)).toEqual(fresh)
    expect(fresh.plants).toEqual([])
  })

  it('does not take back a newer drink, but still saves the note', async () => {
    const here = (await openGarden()).storage
    await here.load(NOW)
    const first = makePlant()
    await here.addPlant(first)
    full = true
    await here.savePlants([{ id: first.id, stage: 2, lastWateredAt: NOW, note: 'Mine' }])
    full = false
    const there = (await openGarden()).storage
    await there.savePlants([{ id: first.id, stage: 3, lastWateredAt: NOW + 1000 }])
    const [after] = (await here.load(NOW)).plants
    expect(after).toMatchObject({ stage: 3, lastWateredAt: NOW + 1000, note: 'Mine' })
  })

  it('saves the weather late, unless another tab has changed it since', async () => {
    const rain = { raining: true, lastSoakAt: NOW }
    const here = (await openGarden()).storage
    await here.load(NOW)
    full = true
    await here.saveWeather(rain)
    expect(await here.load(NOW)).toMatchObject({ weather: rain, onlyInMemory: true })
    full = false
    expect(await here.load(NOW)).toMatchObject({ weather: rain, onlyInMemory: false })
    const there = (await openGarden()).storage
    expect((await there.load(NOW)).weather).toEqual(rain)

    full = true
    await here.saveWeather({ ...rain, raining: false })
    full = false
    await there.saveWeather({ ...rain, lastSoakAt: NOW + 5 })
    expect((await here.load(NOW)).weather).toEqual({ ...rain, lastSoakAt: NOW + 5 })
  })

  it('does not pretend to have started over', async () => {
    const { storage } = await openGarden()
    const before = await storage.load(NOW)
    full = true
    await expect(storage.reset(NOW)).rejects.toThrow()
    expect(await storage.load(NOW)).toEqual(before)
  })
})
