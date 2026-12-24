import { describe, expect, it } from 'vitest'
import { bandOf, landHeight, LAYOUTS, plantWidthAt, slotPosition } from './layouts/index.ts'
import { bandsNeeded, nextFreeSlot, SCENE_SLOTS, slotCount, SLOTS_PER_BAND } from './slots.ts'
import { ZONE_IDS } from './types.ts'

const upTo = (count: number) => Array.from({ length: count }, (_, index) => index)

describe.each(ZONE_IDS)('room in zone %s', (zoneId) => {
  it('shows only its own scene while there is plenty of space', () => {
    expect(bandsNeeded(zoneId, [])).toBe(0)
    expect(bandsNeeded(zoneId, [0, 3])).toBe(0)
  })

  it('always keeps more than a fifth of the visible places free, and never more bands than that takes', () => {
    for (let count = 0; count <= 400; count += 1) {
      const bands = bandsNeeded(zoneId, upTo(count))
      expect(count / slotCount(zoneId, bands)).toBeLessThan(0.8)
      if (bands > 0) expect(count / slotCount(zoneId, bands - 1)).toBeGreaterThanOrEqual(0.8)
    }
  })

  it('shows every plant, however far down it was planted', () => {
    for (const last of [SCENE_SLOTS[zoneId] - 1, SCENE_SLOTS[zoneId], 100, 101]) {
      expect(slotCount(zoneId, bandsNeeded(zoneId, [last]))).toBeGreaterThan(last)
    }
  })

  it('never has fewer places after one more person joins', () => {
    const occupied: number[] = []
    let before = 0
    for (let turn = 0; turn < 200; turn += 1) {
      occupied.push(nextFreeSlot(zoneId, new Set(occupied.map((index) => `${zoneId}:${index}`))).slotIndex)
      const bands = bandsNeeded(zoneId, occupied)
      expect(bands).toBeGreaterThanOrEqual(before)
      before = bands
    }
  })
})

describe.each(ZONE_IDS.flatMap((zoneId) => (['wide', 'tall'] as const).map((layout) => ({ zoneId, layout }))))(
  'the $layout layout of $zoneId',
  ({ zoneId, layout }) => {
    const plot = LAYOUTS[zoneId][layout]

    it('has exactly the slots that saved plants count on', () => {
      expect(plot.slots).toHaveLength(SCENE_SLOTS[zoneId])
      expect(plot.band.slots).toHaveLength(SLOTS_PER_BAND)
    })

    it('puts slot after slot in a place of its own, inside the land', () => {
      const bands = 4
      const places = upTo(slotCount(zoneId, bands)).map((index) => slotPosition(plot, index))
      for (const [index, [x, y]] of places.entries()) {
        const half = plantWidthAt(plot, y) / 2
        expect(x - half).toBeGreaterThanOrEqual(0)
        expect(x + half).toBeLessThanOrEqual(plot.width)
        expect(y).toBeLessThanOrEqual(landHeight(plot, bands))
        const band = bandOf(plot, index)
        if (band >= 0) {
          expect(y).toBeGreaterThan(landHeight(plot, band))
          expect(y).toBeLessThanOrEqual(landHeight(plot, band + 1))
        }
        for (const [otherX, otherY] of places.slice(0, index)) {
          // Close neighbours may overlap a little, but no pot may stand in another's.
          expect(Math.hypot((x - otherX) / half, (y - otherY) / (half * 0.6))).toBeGreaterThan(1.4)
        }
      }
    })
  },
)
