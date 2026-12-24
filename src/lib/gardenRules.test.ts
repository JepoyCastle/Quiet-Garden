import { describe, expect, it } from 'vitest'
import {
  DAY_MS,
  describeGrowth,
  describeTimeAgo,
  describePlant,
  describeWatering,
  getPlantView,
  HOUR_MS,
  moisten,
  waterPlant,
} from './gardenRules.ts'
import { PLANT_CATALOG } from './plantCatalog.ts'
import { PLANT_TYPES } from './types.ts'
import type { Plant, PlantMood, PlantType, Waterer } from './types.ts'

const MINUTE_MS = 60_000
const START = Date.UTC(2026, 3, 1, 8)

const MAYA: Waterer = { ownerKey: 'maya', name: 'Maya' }
const THEO: Waterer = { ownerKey: 'theo', name: 'Theo' }
const RAIN: Waterer = { ownerKey: null, name: 'the rain' }

/** The dormancy table, written out again on purpose. */
const DORMANT_AFTER_DAYS: Record<PlantType, number> = {
  fern: 14,
  succulent: 14,
  wildflower: 5,
  mushroom: 7,
  sunflower: 6,
  daisy: 7,
  waterlily: 10,
  orchid: 14,
  tomato: 5,
  eggplant: 6,
  chili: 7,
  kangkong: 5,
  calamansi: 10,
  strawberry: 6,
  mango_tree: 14,
  cherry_blossom: 14,
}

function makePlant(overrides: Partial<Plant> = {}): Plant {
  return {
    id: 'plant-1',
    zoneId: 'lawn',
    slotIndex: 0,
    ownerKey: 'maya',
    ownerName: 'Maya',
    type: 'fern',
    note: 'Hello from the coast',
    stage: 0,
    plantedAt: START,
    lastGrewAt: null,
    growthBanked: false,
    lastWateredAt: null,
    lastWateredByKey: null,
    lastWateredByName: null,
    ...overrides,
  }
}

const stageAt = (plant: Plant, now: number) => getPlantView(plant, now, false).stage
const moodAt = (plant: Plant, now: number, raining = false) =>
  getPlantView(plant, now, raining).mood

describe('growing', () => {
  it('sprouts a seed with its first drink, straight away', () => {
    const seed = makePlant()
    expect(stageAt(seed, START)).toBe(0)
    expect(stageAt(waterPlant(seed, START, MAYA), START)).toBe(1)
  })

  it('leaves a seed that nobody waters as a seed', () => {
    expect(stageAt(makePlant(), START + 400 * DAY_MS)).toBe(0)
  })

  it('records who gave the drink', () => {
    const byTheo = waterPlant(makePlant(), START, THEO)
    expect(byTheo).toMatchObject({
      lastWateredAt: START,
      lastWateredByKey: 'theo',
      lastWateredByName: 'Theo',
    })
    const byRain = waterPlant(byTheo, START + HOUR_MS, RAIN)
    expect(byRain).toMatchObject({ lastWateredByKey: null, lastWateredByName: 'the rain' })
  })

  it('does not grow twice in 24 hours, however many people water it', () => {
    let plant = waterPlant(makePlant(), START, MAYA)
    for (let minutes = 1; minutes < 24 * 60; minutes += 1) {
      const waterer = [MAYA, THEO, RAIN][minutes % 3]!
      plant = waterPlant(plant, START + minutes * MINUTE_MS, waterer)
      expect(stageAt(plant, START + minutes * MINUTE_MS)).toBe(1)
    }
    expect(stageAt(plant, START + DAY_MS - 1)).toBe(1)
  })

  it('banks a drink during the cooldown and grows by itself at 24 hours', () => {
    const sprout = waterPlant(makePlant(), START, MAYA)
    const banked = waterPlant(sprout, START + 5 * HOUR_MS, THEO)
    expect(stageAt(banked, START + DAY_MS - 1)).toBe(1)
    expect(stageAt(banked, START + DAY_MS)).toBe(2)
  })

  it('banks one drink at most', () => {
    let plant = waterPlant(makePlant(), START, MAYA)
    for (let hour = 1; hour <= 10; hour += 1) plant = waterPlant(plant, START + hour * HOUR_MS, MAYA)
    expect(stageAt(plant, START + DAY_MS)).toBe(2)
    expect(stageAt(plant, START + 100 * DAY_MS)).toBe(2)
  })

  it('starts the next cooldown when banked growth shows, not when it is next looked at', () => {
    const banked = waterPlant(waterPlant(makePlant(), START, MAYA), START + HOUR_MS, MAYA)

    const tooSoon = waterPlant(banked, START + 2 * DAY_MS - 1, MAYA)
    expect(stageAt(tooSoon, START + 2 * DAY_MS - 1)).toBe(2)
    expect(stageAt(tooSoon, START + 2 * DAY_MS)).toBe(3)

    const onTime = waterPlant(banked, START + 2 * DAY_MS, MAYA)
    expect(stageAt(onTime, START + 2 * DAY_MS)).toBe(3)
  })

  it('does not grow by itself without a banked drink', () => {
    const sprout = waterPlant(makePlant(), START, MAYA)
    expect(stageAt(sprout, START + 30 * DAY_MS)).toBe(1)
  })

  it('stops at full bloom', () => {
    let plant = makePlant()
    for (let day = 0; day < 10; day += 1) {
      plant = waterPlant(plant, START + day * DAY_MS, MAYA)
      expect(stageAt(plant, START + day * DAY_MS)).toBe(Math.min(day + 1, 3))
    }
    expect(stageAt(plant, START + 60 * DAY_MS)).toBe(3)
  })

  it('refreshes the soil without growth when the ground is only damp', () => {
    const damp = moisten(makePlant(), START + 20 * DAY_MS, RAIN)
    expect(getPlantView(damp, START + 20 * DAY_MS, false)).toEqual({ stage: 0, mood: 'fresh' })
    expect(stageAt(damp, START + 40 * DAY_MS)).toBe(0)
  })

  it('does not change the plant it was given', () => {
    const plant = Object.freeze(makePlant({ stage: 1, lastGrewAt: START, growthBanked: true }))
    waterPlant(plant, START + 3 * DAY_MS, MAYA)
    moisten(plant, START + 3 * DAY_MS, RAIN)
    expect(plant.stage).toBe(1)
  })
})

describe.each(PLANT_TYPES)('dormancy of a %s', (type) => {
  const limit = DORMANT_AFTER_DAYS[type] * DAY_MS

  it('counts from the last drink and starts at exactly the limit', () => {
    const plant = waterPlant(makePlant({ type }), START + DAY_MS, MAYA)
    expect(moodAt(plant, START + DAY_MS + limit - 1)).toBe('settled')
    expect(moodAt(plant, START + DAY_MS + limit)).toBe('dormant')
  })

  it('counts from planting for a seed that was never watered', () => {
    const seed = makePlant({ type })
    expect(moodAt(seed, START)).toBe('settled')
    expect(moodAt(seed, START + limit - 1)).toBe('settled')
    expect(moodAt(seed, START + limit)).toBe('dormant')
  })

  it('keeps its stage while asleep, for years if need be', () => {
    const plant = makePlant({ type, stage: 2, lastGrewAt: START, lastWateredAt: START })
    expect(getPlantView(plant, START + 3650 * DAY_MS, false)).toEqual({ stage: 2, mood: 'dormant' })
  })

  it('wakes at once when watered', () => {
    const plant = makePlant({ type, stage: 3, lastGrewAt: START, lastWateredAt: START })
    const later = START + 90 * DAY_MS
    expect(moodAt(plant, later)).toBe('dormant')
    expect(getPlantView(waterPlant(plant, later, THEO), later, false)).toEqual({
      stage: 3,
      mood: 'fresh',
    })
  })
})

describe('mood', () => {
  it.each(PLANT_TYPES)('rain makes a %s fresh, even one that was asleep', (type) => {
    expect(moodAt(makePlant({ type }), START + 90 * DAY_MS, true)).toBe('fresh')
    expect(moodAt(makePlant({ type, stage: 2, lastWateredAt: START }), START + 3 * DAY_MS, true)).toBe(
      'fresh',
    )
  })

  it('lets a mushroom shrink back a while after its drink', () => {
    const mushroom = waterPlant(makePlant({ type: 'mushroom', stage: 2 }), START, MAYA)
    expect(moodAt(mushroom, START)).toBe('fresh')
    expect(moodAt(mushroom, START + 4 * DAY_MS)).toBe('settled')
    expect(moodAt(mushroom, START + 4 * DAY_MS, true)).toBe('fresh')
  })

  it.each(PLANT_TYPES)('takes a %s from fresh to settled to dormant, never backwards', (type) => {
    const order: PlantMood[] = ['fresh', 'settled', 'dormant']
    const plant = waterPlant(makePlant({ type }), START, MAYA)
    const seen = Array.from({ length: 20 * 24 }, (_, hour) =>
      order.indexOf(moodAt(plant, START + hour * HOUR_MS)),
    )
    expect(seen).toEqual(seen.toSorted((a, b) => a - b))
    expect(new Set(seen)).toEqual(new Set([0, 1, 2]))
  })
})

describe('a clock that was moved back', () => {
  const now = START - 30 * DAY_MS

  it.each(PLANT_TYPES)('keeps a %s from the future awake and intact', (type) => {
    const plant = makePlant({ type, stage: 2, lastGrewAt: START, lastWateredAt: START })
    expect(getPlantView(plant, now, false).stage).toBe(2)
    expect(moodAt(plant, now)).not.toBe('dormant')

    const watered = waterPlant(plant, now, MAYA)
    expect(getPlantView(watered, now, false)).toEqual({ stage: 2, mood: 'fresh' })
    expect(stageAt(watered, START + DAY_MS)).toBe(3)
  })

  it('still lets a seed from the future sprout', () => {
    const seed = makePlant()
    expect(moodAt(seed, now)).toBe('settled')
    expect(stageAt(waterPlant(seed, now, MAYA), now)).toBe(1)
  })

  it('still produces readable text', () => {
    const plant = makePlant({ stage: 1, lastGrewAt: START, lastWateredAt: START })
    expect(describeTimeAgo(START, now)).toBe('just now')
    for (const text of [
      describeGrowth(plant, now),
      describeGrowth(waterPlant(plant, now, MAYA), now),
      describeWatering(plant, waterPlant(plant, now, MAYA), now),
    ]) {
      expect(text).toMatch(/^[A-Z][^-]*\.$/)
      expect(text).not.toMatch(/NaN|undefined|null|Infinity/)
    }
  })
})

describe('describeTimeAgo', () => {
  it.each([
    [0, 'just now'],
    [2 * MINUTE_MS - 1, 'just now'],
    [2 * MINUTE_MS, '2 minutes ago'],
    [HOUR_MS - 1, '59 minutes ago'],
    [HOUR_MS, 'an hour ago'],
    [2 * HOUR_MS - 1, 'an hour ago'],
    [2 * HOUR_MS, '2 hours ago'],
    [DAY_MS - 1, '23 hours ago'],
    [2 * DAY_MS, '2 days ago'],
    [9.5 * DAY_MS, '9 days ago'],
    [400 * DAY_MS, '400 days ago'],
  ])('after %i ms says "%s"', (elapsed, text) => {
    expect(describeTimeAgo(START - elapsed, START)).toBe(text)
  })

  it('has a single-day wording between one and two days', () => {
    expect(describeTimeAgo(START - DAY_MS, START)).toMatch(/^(yesterday|a day ago)$/)
    expect(describeTimeAgo(START - 2 * DAY_MS + 1, START)).toMatch(/^(yesterday|a day ago)$/)
  })

  it('says something for a plant that has never been watered', () => {
    expect(describeTimeAgo(null, START)).toBe('not yet')
  })
})

describe('describeGrowth', () => {
  const sprout = waterPlant(makePlant(), START, MAYA)
  const banked = waterPlant(sprout, START + HOUR_MS, MAYA)

  it('invites the first drink', () => {
    expect(describeGrowth(makePlant(), START)).toMatch(/next drink/)
  })

  it('tells a resting plant from one that already has its drink', () => {
    expect(describeGrowth(sprout, START + 2 * HOUR_MS)).toBe(
      'Resting. Water it now and it will grow in about 22 hours.',
    )
    expect(describeGrowth(banked, START + 2 * HOUR_MS)).toBe('Will grow in about 22 hours.')
  })

  it('never promises growth sooner than it comes, and uses the singular for one hour', () => {
    expect(describeGrowth(sprout, START)).toContain('about 24 hours')
    expect(describeGrowth(banked, START + 22 * HOUR_MS - 1)).toContain('about 3 hours')
    expect(describeGrowth(banked, START + 22 * HOUR_MS)).toContain('about 2 hours')
    expect(describeGrowth(banked, START + 23 * HOUR_MS)).toContain('about an hour')
    expect(describeGrowth(banked, START + DAY_MS - 1)).toContain('about an hour')
  })

  it('is ready again at exactly 24 hours', () => {
    expect(describeGrowth(sprout, START + DAY_MS)).toMatch(/next drink/)
  })

  it('has nothing left to wait for at full bloom', () => {
    const grown = makePlant({ stage: 3, lastGrewAt: START, lastWateredAt: START })
    expect(describeGrowth(grown, START + HOUR_MS)).toBe('Fully grown.')
    const almost = makePlant({ stage: 2, lastGrewAt: START, growthBanked: true })
    expect(describeGrowth(almost, START + DAY_MS)).toBe('Fully grown.')
  })
})

describe('describeWatering', () => {
  const say = (before: Plant, now: number) =>
    describeWatering(before, waterPlant(before, now, THEO), now)

  it('says when a plant grew, bloomed, woke up or simply had a drink', () => {
    const sprout = makePlant({ stage: 1, lastGrewAt: START, lastWateredAt: START })
    expect(say(sprout, START + DAY_MS)).toBe("Maya's fern grew a little.")
    expect(say(sprout, START + HOUR_MS)).toBe("Maya's fern enjoyed that.")
    expect(say(sprout, START + 14 * DAY_MS)).toBe("Maya's fern woke up and grew a little.")
    expect(say({ ...sprout, stage: 2 }, START + DAY_MS)).toBe("Maya's fern is in full bloom.")
    expect(say({ ...sprout, type: 'mango_tree', stage: 2 }, START + DAY_MS)).toBe(
      "Maya's mango tree is ready to harvest.",
    )
    expect(say({ ...sprout, stage: 3 }, START + 14 * DAY_MS)).toBe("Maya's fern woke up.")
    expect(say({ ...sprout, stage: 3 }, START + 2 * DAY_MS)).toBe("Maya's fern enjoyed that.")
  })

  it('does not credit a drink with growth that was already banked', () => {
    const banked = makePlant({
      stage: 1,
      lastGrewAt: START,
      lastWateredAt: START,
      growthBanked: true,
    })
    expect(say(banked, START + DAY_MS + HOUR_MS)).toBe("Maya's fern enjoyed that.")
  })

  it('uses the plain name of every plant type', () => {
    for (const type of PLANT_TYPES) {
      const name = PLANT_CATALOG[type].label.toLowerCase()
      expect(say(makePlant({ type }), START)).toContain(`'s ${name} `)
    }
  })

  it('can hide the owner and still name the plant', () => {
    expect(describePlant(makePlant({ type: 'fern' }), false)).toBe('A fern')
    expect(describePlant(makePlant({ type: 'fern', ownerName: '' }))).toBe('A fern')
    expect(describePlant(makePlant({ type: 'orchid' }), false)).toBe('An orchid')
    expect(describePlant(makePlant({ type: 'eggplant' }), false)).toBe('An eggplant')
  })

  it('writes the possessive correctly for names that end in s', () => {
    // Both "Chris's" and "Chris'" are accepted English; a plural only takes the apostrophe.
    expect(say(makePlant({ ownerName: 'Chris' }), START)).toMatch(/^Chris('s|') fern grew/)
    expect(say(makePlant({ ownerName: 'The Parkers' }), START)).toMatch(/^The Parkers' fern grew/)
  })
})

/** mulberry32: tiny, and the same seed always replays the same story. */
function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32
  }
}

/** The growth rule restated as directly as possible, to compare the real one against. */
class ExpectedGrowth {
  stage = 0
  private lastRise = -Infinity
  private waiting = false

  passTo(now: number) {
    if (this.waiting && now >= this.lastRise + DAY_MS) this.rise(this.lastRise + DAY_MS)
  }

  drink(now: number) {
    this.passTo(now)
    if (this.stage === 3) return
    if (now >= this.lastRise + DAY_MS) this.rise(now)
    else this.waiting = true
  }

  private rise(at: number) {
    this.stage += 1
    this.lastRise = at
    this.waiting = false
  }
}

/** Finds the exact moments in (from, to] at which an untouched plant visibly moves up. */
function risesWhileWaiting(plant: Plant, from: number, to: number) {
  const rises: { at: number; by: number }[] = []
  let start = from
  while (stageAt(plant, to) > stageAt(plant, start)) {
    let before = start
    let after = to
    while (after - before > 1) {
      const middle = Math.floor((before + after) / 2)
      if (stageAt(plant, middle) > stageAt(plant, start)) after = middle
      else before = middle
    }
    rises.push({ at: after, by: stageAt(plant, after) - stageAt(plant, start) })
    start = after
  }
  return rises
}

describe('thousands of random gardens', () => {
  it('keep the 24-hour rule, never lose a stage and never lose growth they were owed', () => {
    const SEQUENCES = 4000
    const STEPS = 40
    const KEPT_FIELDS = [
      'id',
      'zoneId',
      'slotIndex',
      'ownerKey',
      'ownerName',
      'type',
      'note',
      'plantedAt',
    ] as const
    let risesSeen = 0
    let fullyGrown = 0

    for (let seed = 1; seed <= SEQUENCES; seed += 1) {
      const random = seededRandom(seed)
      const pick = <T>(options: readonly T[]) => options[Math.floor(random() * options.length)]!
      const type = pick(PLANT_TYPES)
      const planted = makePlant({ type })
      const expected = new ExpectedGrowth()
      const story: string[] = []
      const check = (holds: boolean, rule: string) => {
        if (!holds) throw new Error(`${rule}\nseed ${seed}, ${type}: ${story.join(', ')}`)
      }

      let plant = planted
      let now = START
      let raining = false
      let damp = START
      let lastRiseAt = -Infinity
      const noteRise = (at: number, by: number) => {
        check(by === 1, `moved ${by} stages at once`)
        check(at - lastRiseAt >= DAY_MS, `grew again after ${(at - lastRiseAt) / HOUR_MS} hours`)
        lastRiseAt = at
        risesSeen += 1
      }

      for (let step = 0; step < STEPS; step += 1) {
        const stageBefore = stageAt(plant, now)
        const action = pick(['wait', 'wait', 'wait', 'maya', 'theo', 'rain starts', 'rain stops'])
        story.push(action)

        if (action === 'wait') {
          const waitMs = pick([
            random() * HOUR_MS,
            random() * DAY_MS,
            random() * 20 * DAY_MS,
            DAY_MS - 1,
            DAY_MS,
            Math.max(1, lastRiseAt + DAY_MS - now),
          ])
          const until = now + Math.ceil(Number.isFinite(waitMs) ? waitMs : HOUR_MS)
          story.push(`${until - now}ms`)
          for (const rise of risesWhileWaiting(plant, now, until)) noteRise(rise.at, rise.by)
          now = until
          expected.passTo(now)
        } else {
          if (action === 'rain stops') {
            raining = false
            plant = moisten(plant, now, RAIN)
          } else {
            if (action === 'rain starts') raining = true
            const waterer = action === 'maya' ? MAYA : action === 'theo' ? THEO : RAIN
            plant = waterPlant(plant, now, waterer)
            expected.drink(now)
          }
          damp = now
          const gained = stageAt(plant, now) - stageBefore
          if (gained !== 0) noteRise(now, gained)
          check(moodAt(plant, now) === 'fresh', 'a watered plant should be awake and fresh')
        }

        const view = getPlantView(plant, now, raining)
        check(view.stage >= stageBefore, `fell from stage ${stageBefore} to ${view.stage}`)
        check(view.stage === expected.stage, `stage ${view.stage}, expected ${expected.stage}`)
        const asleep = !raining && now - damp >= DORMANT_AFTER_DAYS[type] * DAY_MS
        check((view.mood === 'dormant') === asleep, `mood ${view.mood}, expected asleep=${asleep}`)
        if (raining) check(view.mood === 'fresh', 'rain should keep every plant fresh')
      }

      for (const field of KEPT_FIELDS) {
        check(plant[field] === planted[field], `${field} changed`)
      }
      if (stageAt(plant, now) === 3) fullyGrown += 1
    }

    // Guards against a test that passes because nothing ever happened.
    expect(risesSeen).toBeGreaterThan(SEQUENCES)
    expect(fullyGrown).toBeGreaterThan(SEQUENCES / 2)
  })

  it('never store a lower stage or grow more than they were owed when the clock jumps about', () => {
    for (let seed = 1; seed <= 1000; seed += 1) {
      const random = seededRandom(seed)
      let plant = makePlant()
      let now = START
      for (let step = 0; step < 40; step += 1) {
        now += Math.round((random() - 0.4) * 10 * DAY_MS)
        const next = random() < 0.7 ? waterPlant(plant, now, MAYA) : moisten(plant, now, RAIN)
        const gained = next.stage - plant.stage
        // One stage that was banked earlier, plus one for this drink, is the most there can be.
        if (gained < 0 || gained > 2 || next.stage > 3) {
          throw new Error(`seed ${seed}, step ${step}: stage ${plant.stage} became ${next.stage}`)
        }
        if (moodAt(next, now) !== 'fresh') throw new Error(`seed ${seed}: not fresh after a drink`)
        plant = next
      }
    }
  })
})
