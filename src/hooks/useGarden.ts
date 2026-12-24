import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  currentVisitor,
  listVisitors,
  loadDevice,
  newKey,
  saveLateChanges,
  saveVisitorName,
  subscribeToDevice,
  updateDevice,
} from '../lib/device.ts'
import {
  DAY_MS,
  describeWatering,
  moisten,
  NAME_MAX_LENGTH,
  NOTE_MAX_LENGTH,
  waterPlant,
} from '../lib/gardenRules.ts'
import * as keeper from '../lib/keeper.ts'
import type { KeeperSignIn } from '../lib/keeper.ts'
import { slotKey } from '../lib/slots.ts'
import { changeBetween, createGardenStorage, GardenError } from '../lib/storage.ts'
import { isSupabaseConfigured } from '../lib/supabase.ts'
import type { GardenSnapshot, Plant, PlantType, Slot, Visitor, Waterer } from '../lib/types.ts'
import { canPlantMore, canWaterPlant, plantsOwnedBy } from '../lib/visitorRules.ts'

const storage = createGardenStorage()
const RAIN: Waterer = { ownerKey: null, name: 'the rain' }
const TICK_MS = 30_000
const NOT_REACHED = 'That did not reach the garden. Please try again.'
const PLANTS_WAITING =
  'Your plants are safe, but not back in your hands yet. Trying again in a moment.'
const NOT_SAVED = isSupabaseConfigured()
  ? 'This browser will not remember which plants are yours once you close the page.'
  : 'This browser is not saving the garden, so it only lasts until you close the page.'

export interface NewPlant {
  ownerName: string
  type: PlantType
  note: string
}

export interface Notice {
  id: number
  text: string
  /** The end of the window to speak from. If it does not matter, toast.css decides. */
  at?: 'top' | 'foot'
}

export interface Garden {
  /** False until the first load has finished. */
  ready: boolean
  plants: Plant[]
  raining: boolean
  /** Garden time: real time plus any simulated days. */
  now: number
  me: Visitor
  /** The keeper is signed in here, so every plant has its name and note. */
  asKeeper: boolean
  visitors: Visitor[]
  /** How many days "Simulate +1 day" has added. */
  daysAhead: number
  /** Goes up by one each time someone here waters a plant; use as a key to replay the splash. */
  splashes: Readonly<Record<string, number>>
  /** The latest thing that happened, for a toast and screen readers. */
  notice: Notice | null
  /** Puts a sentence in the toast. */
  say(text: string, at?: Notice['at']): void
  /** Resolves true when the seed is in the ground. Failures are explained in the notice. */
  claimSpot(slot: Slot, input: NewPlant): Promise<boolean>
  water(plantId: string, asKeeper?: boolean): Promise<void>
  /** Resolves true when saved. Only works on the current visitor's own plants. */
  updateNote(plantId: string, note: string): Promise<boolean>
  /** Takes this visitor's own plant out of the garden. */
  removePlant(plantId: string): Promise<boolean>
  /** Remembers the name this browser gave. */
  introduce(name: string): void
  signInKeeper(email: string, password: string): Promise<KeeperSignIn>
  signOutKeeper(): Promise<void>
  setRaining(raining: boolean): Promise<void>
  switchVisitor(ownerKey: string): void
  /** Adds a pretend visitor and switches to them. */
  addVisitor(name: string): void
  skipDay(): void
  resetGarden(): Promise<void>
}

function gardenNow(): number {
  return Date.now()
}

export function useGarden(): Garden {
  const [snapshot, setSnapshot] = useState<GardenSnapshot | null>(null)
  const [device, setDevice] = useState(loadDevice)
  const [now, setNow] = useState(gardenNow)
  const [splashes, setSplashes] = useState<Record<string, number>>({})
  const [notice, setNotice] = useState<Notice | null>(null)
  const noticeId = useRef(0)
  const latestLoad = useRef(0)
  /** The last load failed or was not complete, so what is on screen may be out of date. */
  const stale = useRef(false)
  const onlyInMemory = useRef(false)
  const soaking = useRef(false)
  const beingWatered = useRef(new Set<string>())
  /** How many local writes are in flight. Realtime reloads wait until they finish. */
  const writing = useRef(0)
  const snapshotRef = useRef<GardenSnapshot | null>(null)
  snapshotRef.current = snapshot

  const me = useMemo(() => currentVisitor(device), [device])
  const visitors = useMemo(() => listVisitors(device), [device])

  const say = useCallback((text: string, at?: Notice['at']) => {
    noticeId.current += 1
    setNotice({ id: noticeId.current, text, at })
  }, [])

  /** Never rejects: a change that was saved stays saved even if reading it back fails. */
  const refresh = useCallback(async () => {
    latestLoad.current += 1
    const turn = latestLoad.current
    try {
      const next = await storage.load(gardenNow())
      // A slow answer must not overwrite a newer one.
      if (turn !== latestLoad.current) return
      stale.current = next.plantsWaiting === true
      onlyInMemory.current = !saveLateChanges() || next.onlyInMemory === true
      if (next.plantsWaiting && !snapshotRef.current?.plantsWaiting) say(PLANTS_WAITING)
      snapshotRef.current = next
      setSnapshot(next)
      setNow(gardenNow())
    } catch {
      if (turn !== latestLoad.current) return
      stale.current = true
      say('The garden is hard to reach just now. Trying again in a moment.')
    }
  }, [say])

  /** For what someone put into words or into the ground: they should know if it will not last. */
  const sayKept = useCallback(
    (text: string) => say(onlyInMemory.current ? `${text} ${NOT_SAVED}` : text),
    [say],
  )

  // First load, then follow changes made in other tabs.
  useEffect(() => {
    void refresh()
    const stopGarden = storage.subscribe(() => {
      if (writing.current === 0) void refresh()
    })
    const stopDevice = subscribeToDevice(() => setDevice(loadDevice()))
    return () => {
      stopGarden()
      stopDevice()
    }
  }, [refresh])

  // Let time pass while the page is open, and catch up when it comes back into view.
  useEffect(() => {
    const tick = () => {
      setNow(gardenNow())
      const saved = saveLateChanges() && !onlyInMemory.current
      if (stale.current || !saved) void refresh()
    }
    // A tab that was put to sleep has not heard what happened in the others. One that is being
    // hidden may be closed next, so that is the last chance to save what was refused before.
    const comeOrGo = () => {
      if (document.hidden) return tick()
      setNow(gardenNow())
      void refresh()
    }
    const timer = window.setInterval(tick, TICK_MS)
    document.addEventListener('visibilitychange', comeOrGo)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', comeOrGo)
    }
  }, [refresh])

  const soakEverything = useCallback(async () => {
    const time = gardenNow()
    const { plants } = await storage.load(time)
    await storage.savePlants(
      plants.map((plant) => changeBetween(plant, waterPlant(plant, time, RAIN))),
    )
    await storage.saveWeather({ raining: true, lastSoakAt: time })
    await refresh()
  }, [refresh])

  // Rain falls on every zone at once, and rain that lasts for days waters everyone once a day.
  // Rain is no longer a visitor control. The garden stays under a clear sky.
  const raining = false
  const lastSoakAt = snapshot?.weather.lastSoakAt ?? null
  const soakDue = false
  useEffect(() => {
    if (!soakDue || soaking.current) return
    soaking.current = true
    // Looks again whenever time moves on, so a soak that failed is simply tried later.
    soakEverything()
      .catch(() => {})
      .finally(() => {
        soaking.current = false
      })
  }, [soakDue, now, lastSoakAt, soakEverything])

  const setRaining = useCallback(
    async (next: boolean) => {
      try {
        if (next) {
          await soakEverything()
          say('A soft rain is falling. Everyone gets a drink.')
          return
        }
        const time = gardenNow()
        const { plants, weather } = await storage.load(time)
        await storage.savePlants(
          plants.map((plant) => changeBetween(plant, moisten(plant, time, RAIN))),
        )
        await storage.saveWeather({ ...weather, raining: false })
        await refresh()
        say('The rain has passed.')
      } catch {
        say(NOT_REACHED)
      }
    },
    [refresh, say, soakEverything],
  )

  const claimSpot = useCallback(
    async ({ zoneId, slotIndex }: Slot, input: NewPlant) => {
      const time = gardenNow()
      const ownerName = (input.ownerName || me.name).trim().slice(0, NAME_MAX_LENGTH)
      if (!ownerName) return false
      const owned = plantsOwnedBy(snapshotRef.current?.plants ?? [], me.ownerKey)
      if (!canPlantMore(owned.length)) {
        say('You already have two plants. Remove one if you want to plant here.')
        return false
      }
      const seed: Plant = {
        id: newKey('plant'),
        zoneId,
        slotIndex,
        ownerKey: me.ownerKey,
        ownerName,
        type: input.type,
        note: input.note.trim().slice(0, NOTE_MAX_LENGTH),
        stage: 0,
        plantedAt: time,
        lastGrewAt: null,
        growthBanked: false,
        lastWateredAt: null,
        lastWateredByKey: null,
        lastWateredByName: null,
      }
      const planted = raining ? moisten(seed, time, RAIN) : seed
      writing.current += 1
      try {
        await storage.addPlant(planted)
      } catch (error) {
        if (error instanceof GardenError) {
          await refresh()
          // An answer can get lost after the seed is in the ground. Then it is their own plant that
          // is in the way of the second try.
          const here = snapshotRef.current?.plants.find((plant) => slotKey(plant) === slotKey(seed))
          const isMine = here?.ownerKey === me.ownerKey
          say(isMine ? 'Your plant is already growing here.' : error.message)
        } else {
          stale.current = true
          say(NOT_REACHED)
        }
        return false
      } finally {
        writing.current -= 1
      }
      // Only now, because the form closes as soon as something grows there. If the seed had been
      // refused, the message in it would be lost.
      setSnapshot((current) => {
        if (!current) return current
        const others = current.plants.filter((plant) => plant.id !== planted.id)
        const next = { ...current, plants: [...others, planted] }
        snapshotRef.current = next
        return next
      })
      // Remember the name for next time. Planting again under a corrected name fixes a typo.
      setDevice(
        updateDevice((saved) =>
          saved.self.ownerKey === me.ownerKey
            ? { ...saved, self: { ...saved.self, name: ownerName } }
            : saved,
        ),
      )
      await refresh()
      sayKept(`${ownerName} planted a seed.`)
      return true
    },
    [me.name, me.ownerKey, raining, refresh, say, sayKept],
  )

  const water = useCallback(
    async (plantId: string, asKeeper = false) => {
      // Two overlapping drinks would both start from the same old plant, and one would be lost.
      if (beingWatered.current.has(plantId)) return
      beingWatered.current.add(plantId)
      setSplashes((counts) => ({ ...counts, [plantId]: (counts[plantId] ?? 0) + 1 }))
      const time = gardenNow()
      const before = snapshotRef.current?.plants.find((plant) => plant.id === plantId)
      if (!before) {
        beingWatered.current.delete(plantId)
        return
      }
      if (!canWaterPlant(before, me.ownerKey, asKeeper)) {
        beingWatered.current.delete(plantId)
        say('You can water the plants you planted.')
        return
      }
      const waterer: Waterer = { ownerKey: me.ownerKey, name: me.name || 'a visitor' }
      const after = waterPlant(before, time, waterer)
      writing.current += 1
      setSnapshot((current) => {
        if (!current) return current
        const next = {
          ...current,
          plants: current.plants.map((plant) => (plant.id === plantId ? after : plant)),
        }
        snapshotRef.current = next
        return next
      })
      try {
        await storage.waterPlant(before, time, waterer)
        await refresh()
        // A shared garden goes by its own clock, so look at what the drink really did.
        const watered = snapshotRef.current?.plants.find((plant) => plant.id === plantId)
        if (watered) say(describeWatering(before, watered, time))
      } catch {
        setSnapshot((current) => {
          if (!current) return current
          const next = {
            ...current,
            plants: current.plants.map((plant) => (plant.id === plantId ? before : plant)),
          }
          snapshotRef.current = next
          return next
        })
        stale.current = true
        say(NOT_REACHED)
      } finally {
        writing.current -= 1
        beingWatered.current.delete(plantId)
      }
    },
    [me, refresh, say],
  )

  const removePlant = useCallback(
    async (plantId: string) => {
      const plant = snapshotRef.current?.plants.find((candidate) => candidate.id === plantId)
      if (!plant || plant.ownerKey !== me.ownerKey) return false
      writing.current += 1
      setSnapshot((current) => {
        if (!current) return current
        const next = { ...current, plants: current.plants.filter((item) => item.id !== plantId) }
        snapshotRef.current = next
        return next
      })
      try {
        await storage.removePlant(plantId)
        await refresh()
        sayKept('Your plant is out of the garden.')
        return true
      } catch {
        await refresh()
        say(NOT_REACHED)
        return false
      } finally {
        writing.current -= 1
      }
    },
    [me.ownerKey, refresh, say, sayKept],
  )

  const introduce = useCallback((name: string) => {
    setDevice(saveVisitorName(name))
  }, [])

  const signInKeeper = useCallback(
    async (email: string, password: string) => {
      const answer = await keeper.signInKeeper(email, password)
      // The names and notes come from the database, and only now that it knows who is asking.
      if (answer === 'welcome') await refresh()
      return answer
    },
    [refresh],
  )

  /** Takes everybody's names and notes off the screen, without asking the garden first. */
  const hideTags = useCallback(() => {
    // An answer that is still on its way may hold them too.
    latestLoad.current += 1
    setNotice(null)
    setSnapshot((current) => {
      if (!current) return current
      const plants = current.plants.map((plant) =>
        plant.ownerKey === me.ownerKey
          ? plant
          : { ...plant, ownerName: '', note: '', lastWateredByName: null },
      )
      const next = { ...current, plants, asKeeper: false }
      snapshotRef.current = next
      return next
    })
  }, [me.ownerKey])

  const signOutKeeper = useCallback(async () => {
    hideTags()
    await keeper.signOutKeeper()
    // Whoever locked the view need not wait for this, and without a connection it takes a while.
    void refresh()
  }, [hideTags, refresh])

  useEffect(
    () =>
      keeper.onKeeperLeft(() => {
        hideTags()
        void refresh()
      }),
    [hideTags, refresh],
  )

  const updateNote = useCallback(
    async (plantId: string, note: string) => {
      try {
        const { plants } = await storage.load(gardenNow())
        const plant = plants.find((candidate) => candidate.id === plantId)
        if (!plant || plant.ownerKey !== me.ownerKey) return false
        await storage.saveNote(plantId, note.trim().slice(0, NOTE_MAX_LENGTH))
        await refresh()
        sayKept('Your tag has a new note.')
        return true
      } catch {
        say(NOT_REACHED)
        return false
      }
    },
    [me.ownerKey, refresh, say, sayKept],
  )

  const switchVisitor = useCallback((ownerKey: string) => {
    setDevice(updateDevice((saved) => ({ ...saved, currentOwnerKey: ownerKey })))
  }, [])

  const addVisitor = useCallback((name: string) => {
    const trimmed = name.trim().slice(0, NAME_MAX_LENGTH)
    if (!trimmed) return
    const guest: Visitor = { ownerKey: newKey('guest'), name: trimmed }
    setDevice(
      updateDevice((saved) => ({
        ...saved,
        guests: [...saved.guests, guest],
        currentOwnerKey: guest.ownerKey,
      })),
    )
  }, [])

  const skipDay = useCallback(() => {
    setDevice(
      updateDevice((saved) => ({ ...saved, clockOffsetMs: saved.clockOffsetMs + DAY_MS })),
    )
    setNow(gardenNow())
    say('A day drifts by.')
  }, [say])

  const resetGarden = useCallback(async () => {
    try {
      // The clock goes back only once the garden has: old plants would seem to be from the future.
      await storage.reset(Date.now())
      setDevice(updateDevice((saved) => ({ ...saved, clockOffsetMs: 0 })))
      setSplashes({})
      await refresh()
      say('The garden is empty again.')
    } catch {
      say(NOT_REACHED)
    }
  }, [refresh, say])

  return {
    ready: snapshot !== null,
    plants: snapshot?.plants ?? [],
    raining,
    now,
    me,
    asKeeper: snapshot?.asKeeper === true,
    visitors,
    daysAhead: Math.round(device.clockOffsetMs / DAY_MS),
    splashes,
    notice,
    say,
    claimSpot,
    water,
    updateNote,
    setRaining,
    switchVisitor,
    addVisitor,
    skipDay,
    resetGarden,
    removePlant,
    introduce,
    signInKeeper,
    signOutKeeper,
  }
}
