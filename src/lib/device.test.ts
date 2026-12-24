import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Device } from './device.ts'
import type { Visitor } from './types.ts'

let saved: Map<string, string>

/** Loads the module afresh, the way reloading the page would. */
async function openPage() {
  vi.resetModules()
  return import('./device.ts')
}

function stubLocalStorage(overrides: Partial<Storage> = {}) {
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
    ...overrides,
  })
}

/** Replaces the one saved device record with other text. */
function overwriteSaved(raw: string) {
  for (const key of saved.keys()) saved.set(key, raw)
}

beforeEach(() => {
  saved = new Map()
  stubLocalStorage()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('whose browser this is', () => {
  it('makes one key on the first visit and keeps it', async () => {
    const first = (await openPage()).loadDevice()
    expect(first.self).toEqual({ ownerKey: expect.stringMatching(/.+/), name: '' })
    expect(first.currentOwnerKey).toBe(first.self.ownerKey)
    expect(first.clockOffsetMs).toBe(0)

    const page = await openPage()
    expect(page.loadDevice()).toEqual(first)
    expect(page.loadDevice()).toEqual(first)
  })

  it('gives different browsers different keys', async () => {
    const mine = (await openPage()).loadDevice()
    saved = new Map()
    const yours = (await openPage()).loadDevice()
    expect(yours.self.ownerKey).not.toBe(mine.self.ownerKey)
  })

  it('stays the same when storage is blocked, for as long as the page is open', async () => {
    const refuse = () => {
      throw new Error('storage is blocked')
    }
    stubLocalStorage({ getItem: refuse, setItem: refuse })
    const page = await openPage()
    const first = page.loadDevice()
    page.updateDevice((device) => ({ ...device, clockOffsetMs: 5 }))
    expect(page.loadDevice()).toEqual({ ...first, clockOffsetMs: 5 })
  })

  it('starts over instead of crashing when the saved record is damaged', async () => {
    ;(await openPage()).loadDevice()
    for (const raw of ['{oops', 'null', '7', '[]', '{}', '{"self":{"ownerKey":3}}']) {
      overwriteSaved(raw)
      const page = await openPage()
      const device = page.loadDevice()
      expect(page.currentVisitor(device)).toEqual(device.self)
      expect(page.loadDevice().self).toEqual(device.self)
    }
  })
})

describe('a browser that stops saving for a while', () => {
  let full = false
  const lily = { ownerKey: 'guest-lily', name: 'Lily' }
  const addGuest = (guest: Visitor) => (device: Device) => ({
    ...device,
    guests: [...device.guests, guest],
    currentOwnerKey: guest.ownerKey,
  })

  beforeEach(() => {
    full = false
    const setItem = (key: string, value: string) => {
      if (full) throw new Error('no room left')
      saved.set(key, value)
    }
    stubLocalStorage({ setItem })
  })

  it('remembers a first visitor, and saves them later', async () => {
    full = true
    const page = await openPage()
    const { self } = page.loadDevice()
    expect(page.loadDevice().self).toEqual(self)
    expect(page.saveLateChanges()).toBe(false)
    full = false
    expect(page.saveLateChanges()).toBe(true)
    expect((await openPage()).loadDevice().self).toEqual(self)
  })

  it('saves a guest later, next to one from another tab', async () => {
    const here = await openPage()
    here.loadDevice()
    full = true
    here.updateDevice(addGuest(lily))
    expect(here.loadDevice().guests).toEqual([lily])
    expect(here.saveLateChanges()).toBe(false)

    full = false
    const bob = { ownerKey: 'guest-bob', name: 'Bob' }
    ;(await openPage()).updateDevice(addGuest(bob))
    expect(here.saveLateChanges()).toBe(true)
    const device = (await openPage()).loadDevice()
    expect(device.guests).toEqual([bob, lily])
    expect(device.currentOwnerKey).toBe(lily.ownerKey)
  })
})

describe('switching visitor', () => {
  it('changes who is watering but not who the browser belongs to', async () => {
    const page = await openPage()
    const { self } = page.loadDevice()
    const guest = { ownerKey: 'guest-lily', name: 'Lily' }
    page.updateDevice((device) => ({
      ...device,
      guests: [...device.guests, guest],
      currentOwnerKey: guest.ownerKey,
    }))

    const reopened = await openPage()
    const device = reopened.loadDevice()
    expect(device.self).toEqual(self)
    expect(reopened.currentVisitor(device)).toEqual(guest)
    expect(reopened.listVisitors(device)[0]).toEqual(self)
  })

  it('keeps guests, and lets them be chosen', async () => {
    const page = await openPage()
    const guest = { ownerKey: page.newKey('guest'), name: 'Noor' }
    page.updateDevice((device) => ({
      ...device,
      guests: [...device.guests, guest],
      currentOwnerKey: guest.ownerKey,
    }))

    const reopened = await openPage()
    const device = reopened.loadDevice()
    expect(device.guests).toEqual([guest])
    expect(reopened.listVisitors(device)).toContainEqual(guest)
    expect(reopened.currentVisitor(device)).toEqual(guest)
  })

  it.each(['someone-who-left', 42])('falls back to self for the unknown key %j', async (key) => {
    const { self } = (await openPage()).loadDevice()
    overwriteSaved(JSON.stringify({ self, guests: 'none', currentOwnerKey: key }))
    const page = await openPage()
    const device = page.loadDevice()
    expect(page.currentVisitor(device)).toEqual(self)
    expect(device.guests).toEqual([])
    expect(device.clockOffsetMs).toBe(0)
  })

  it('offers every visitor once', async () => {
    const page = await openPage()
    const keys = page.listVisitors(page.loadDevice()).map((visitor) => visitor.ownerKey)
    expect(new Set(keys).size).toBe(keys.length)
  })
})

describe('a visitor introducing themselves', () => {
  it('keeps the name on this browser for the next visit', async () => {
    const page = await openPage()
    page.loadDevice()
    const named = page.saveVisitorName('  Ines  ')
    expect(named.self.name).toBe('Ines')
    expect((await openPage()).loadDevice().self.name).toBe('Ines')
  })
})

describe('newKey', () => {
  it.each([
    ['with randomUUID', undefined],
    ['without it, as on a plain http address', {}],
  ])('makes unique keys %s', async (_label, cryptoStub) => {
    if (cryptoStub) vi.stubGlobal('crypto', cryptoStub)
    const { newKey } = await openPage()
    const keys = Array.from({ length: 1000 }, () => newKey('plant'))
    expect(new Set(keys).size).toBe(1000)
    for (const key of keys) expect(key).toMatch(/^plant-\S+$/)
  })
})
