import { describe, expect, it } from 'vitest'
import { LAYOUTS, waterIn } from '../../lib/layouts/index.ts'
import type { Point } from '../../lib/layouts/index.ts'
import { seededRandom } from '../ground/shapes.ts'
import { createBasin, depthAt, isWater, placeInWater } from './basin.ts'
import { pondIslands } from './pondIslands.ts'
import { BEAT, momentAt, planSwim } from './swim.ts'
import type { Moment, Waters } from './swim.ts'

const LENGTH = 104

function release(at: Point, heading: number): Moment {
  return { at, heading, turn: 0, speed: 30, age: 0 }
}

/** Swims on in the short plans the garden uses, now and then frightened by a tap close by. */
function longSwim(basin: Waters['basin'], start: Moment, temper: number, minutes: number): Moment[] {
  const way = [start]
  let from = start
  for (let turn = 0; turn < minutes * 10; turn += 1) {
    const tap: Point = [from.at[0] + 40 * Math.sin(turn), from.at[1] + 30 * Math.cos(turn)]
    const fright = turn % 5 === 4 ? { from: tap, age: from.age } : null
    const plan = planSwim(from, 9, { basin, length: LENGTH, temper, fright, others: () => [] })
    const kept = plan.slice(1, Math.round(6 / BEAT) + 1)
    way.push(...kept)
    from = kept.at(-1) ?? from
  }
  return way
}

describe.each(['wide', 'tall'] as const)('koi in the %s pond', (layout) => {
  const plot = LAYOUTS.pond[layout]

  it.each([0, 3])('keep off the banks with %i more strips of garden', (bands) => {
    const pond = createBasin(waterIn(plot, bands))
    const basin = createBasin(waterIn(plot, bands), pondIslands(layout))
    for (const temper of [0.1, 0.45, 0.8]) {
      const start = placeInWater(basin, basin.bounds, 80, seededRandom(temper * 100)) ?? [0, 0]
      const way = longSwim(basin, release(start, temper * 360), temper, 4)
      expect(Math.min(...way.map(({ at }) => depthAt(pond, at)))).toBeGreaterThan(10)
      // In a narrow corner one may slip across the edge of a pad, but not for long.
      const across = way.filter(({ at }) => depthAt(basin, at) < 0)
      expect(across.length / way.length).toBeLessThan(0.03)
    }
  })

  it('never jump, spin or stop', () => {
    const basin = createBasin(waterIn(plot, 0), pondIslands(layout))
    const start = placeInWater(basin, basin.bounds, 80, seededRandom(8)) ?? [0, 0]
    const way = longSwim(basin, release(start, 20), 0.3, 6)
    way.slice(1).forEach((moment, index) => {
      const before = way[index] ?? moment
      const step = Math.hypot(moment.at[0] - before.at[0], moment.at[1] - before.at[1])
      expect(step).toBeLessThan(LENGTH * 2.2 * BEAT)
      expect(moment.speed).toBeGreaterThan(5)
      expect(Math.abs(moment.heading - before.heading)).toBeLessThan(26)
    })
  })
})

describe('swimming', () => {
  const pond = createBasin([
    { kind: 'open', outline: [[0, 0], [1000, 0], [1000, 800], [0, 800]] },
  ])
  const waters: Waters = { basin: pond, length: LENGTH, temper: 0.4, fright: null, others: () => [] }

  it('gets away from a tap quickly, then calms down', () => {
    const start = release([500, 400], 0)
    const tap: Point = [540, 400]
    const plan = planSwim(start, 9, { ...waters, fright: { from: tap, age: 0 } })
    const distance = (moment: Moment) => Math.hypot(moment.at[0] - tap[0], moment.at[1] - tap[1])
    expect(distance(momentAt(plan, 2))).toBeGreaterThan(110)
    expect(momentAt(plan, 0.6).speed).toBeGreaterThan(80)
    expect(momentAt(plan, 8).speed).toBeLessThan(60)
  })

  it('reads a plan between its moments', () => {
    const plan = planSwim(release([500, 400], 0), 2, waters)
    const [first, second] = plan
    expect(momentAt(plan, BEAT / 2).at[0]).toBeCloseTo(((first?.at[0] ?? 0) + (second?.at[0] ?? 0)) / 2)
    expect(momentAt(plan, 99)).toEqual(plan.at(-1))
  })
})

describe('water', () => {
  const left = { kind: 'open' as const, outline: [[0, 0], [100, 0], [100, 100], [0, 100]] as const }
  const right = { kind: 'open' as const, outline: [[80, 0], [200, 0], [200, 100], [80, 100]] as const }

  it('has no shore where two patches overlap', () => {
    const both = createBasin([left, right])
    expect(depthAt(both, [90, 50])).toBeGreaterThan(40)
    expect(depthAt(createBasin([left]), [90, 50])).toBeCloseTo(10)
    expect(depthAt(both, [90, -20])).toBeLessThan(0)
  })

  it('only offers places that are in it and in the window', () => {
    let turn = 0
    const random = () => ((turn += 1) * 0.618034) % 1
    const both = createBasin([left, right])
    const spot = placeInWater(both, { left: 120, top: -50, right: 900, bottom: 60 }, 10, random)
    expect(spot && isWater(both, spot) && spot[0] >= 120 && spot[1] <= 60).toBe(true)
    expect(placeInWater(both, { left: 300, top: 0, right: 900, bottom: 60 }, 10, random)).toBeNull()
  })
})
