import { describe, expect, it } from 'vitest'
import { TIME_LABELS, timeOfDayAt, TIMES_OF_DAY } from './timeOfDay.ts'

const at = (hour: number, minute = 0) => timeOfDayAt(new Date(2026, 5, 15, hour, minute))

describe('timeOfDayAt', () => {
  it('changes light on the hour, by local time', () => {
    expect([at(4, 59), at(5), at(11, 59), at(12)]).toEqual(['night', 'morning', 'morning', 'afternoon'])
    expect([at(16, 59), at(17), at(19, 59), at(20)]).toEqual(['afternoon', 'golden', 'golden', 'night'])
    expect([at(0), at(23, 59)]).toEqual(['night', 'night'])
  })

  it('visits every light in a day, and each has a label', () => {
    const seen = new Set(Array.from({ length: 24 }, (_, hour) => at(hour)))
    expect(seen).toEqual(new Set(TIMES_OF_DAY))
    for (const time of TIMES_OF_DAY) expect(TIME_LABELS[time]).toBeTruthy()
  })
})
