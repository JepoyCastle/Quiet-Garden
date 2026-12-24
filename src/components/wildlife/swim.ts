import type { Point } from '../../lib/layouts/index.ts'
import { depthAt } from './basin.ts'
import type { Basin } from './basin.ts'

/**
 * A koi's way through the water, worked out some seconds ahead. Like a real one it looks where
 * it is going and turns before it meets the shore, so it can live in a pond of any shape.
 */

/** The pond is seen at a slant: what is as deep as it is wide looks this much flatter. */
export const SLANT = 0.72

/** Seconds between two moments of a plan. */
export const BEAT = 0.16

/** Where a koi is and how it is moving. */
export interface Moment {
  at: Point
  /** Degrees clockwise from the right, seen from straight above. Never wraps around. */
  heading: number
  /** Degrees per second. */
  turn: number
  /** Units per second. */
  speed: number
  /** Seconds it has been swimming, which is what its wandering depends on. */
  age: number
}

/** Something it wants to get away from. */
export interface Fright {
  from: Point
  /** The koi's age when it happened. */
  age: number
}

export interface Waters {
  basin: Basin
  /** Length of the koi. */
  length: number
  /** Any number; gives every koi its own way of wandering. */
  temper: number
  fright: Fright | null
  /** Where the other koi will be, so many seconds from the start of the plan. */
  others: (seconds: number) => readonly Point[]
}

const EASY_SPEED = 0.33
const DART_SPEED = 1.35
const DART_SECONDS = 0.8
const FRIGHT_SECONDS = 1.8

const EASY_TURN = 46
const FRIGHT_TURN = 150
/** Turns it weighs up besides the one it feels like, as parts of the sharpest it can make. */
const CHOICES = [-1, -0.6, -0.25, 0.25, 0.6, 1]
const LOOK_AHEAD = [0.25, 0.7, 1.4, 2.2]

const radians = (degrees: number) => (degrees * Math.PI) / 180

function ahead([x, y]: Point, heading: number, distance: number): Point {
  return [
    x + Math.cos(radians(heading)) * distance,
    y + Math.sin(radians(heading)) * distance * SLANT,
  ]
}

/** The turn it would make if nothing were in the way: slow, and never quite straight on. */
function wandering(age: number, temper: number): number {
  return 13 * Math.sin(age * 0.29 + temper * 5.1) + 9 * Math.sin(age * 0.67 + temper * 9.7)
}

/** How sharply it stops wanting to be in a place, from 0 (fine) to 1 and up (no). */
const crowding = (distance: number, room: number) => Math.max(0, 1 - distance / room) ** 2

function effort(from: Moment, turn: number, waters: Waters, seconds: number, alarm: number): number {
  const { basin, length, temper, fright, others } = waters
  let sum = ((turn - wandering(from.age, temper)) / EASY_TURN) ** 2 * 0.35
  const reach = Math.max(from.speed, length * EASY_SPEED)
  for (const later of LOOK_AHEAD) {
    const heading = from.heading + turn * later
    const middle = ahead(from.at, from.heading + (turn * later) / 2, reach * later)
    const nose = ahead(middle, heading, length * 0.5)
    // What it is about to bump into counts for more than what is still far off.
    sum += (crowding(depthAt(basin, nose), length * 0.46) * 34) / (1 + later)
    for (const other of others(seconds + later)) {
      const apart = Math.hypot(nose[0] - other[0], (nose[1] - other[1]) / SLANT)
      sum += crowding(apart, length * 1.5) * 0.8
    }
    if (fright && alarm > 0) {
      const away = Math.atan2((from.at[1] - fright.from[1]) / SLANT, from.at[0] - fright.from[0])
      sum += (1 - Math.cos(radians(heading) - away)) * alarm * 0.8
    }
  }
  return sum
}

function next(from: Moment, waters: Waters, seconds: number): Moment {
  const { basin, length, temper, fright } = waters
  const since = fright ? from.age - fright.age : Infinity
  const alarm = Math.max(0, 1 - since / FRIGHT_SECONDS)
  const sharpest = EASY_TURN + (FRIGHT_TURN - EASY_TURN) * alarm

  let turn = 0
  let least = Infinity
  for (const choice of [wandering(from.age, temper), ...CHOICES.map((part) => part * sharpest)]) {
    const cost = effort(from, choice, waters, seconds, alarm)
    if (cost < least) [least, turn] = [cost, choice]
  }
  const nimble = sharpest * 2.2 * BEAT
  turn = from.turn + Math.min(nimble, Math.max(-nimble, turn - from.turn))

  const lazy = 1 + 0.28 * Math.sin(from.age * 0.41 + temper * 3)
  const dart = since < 6 ? DART_SPEED * Math.exp(-since / DART_SECONDS) : 0
  // It slows down where it has little room to turn.
  const room = Math.min(1, Math.max(0.35, depthAt(basin, ahead(from.at, from.heading, length * (0.6 + from.speed / 200))) / 34))
  const wanted = length * (EASY_SPEED * lazy + dart) * room
  const speed = from.speed + (wanted - from.speed) * (dart > 0.05 || wanted < from.speed ? 0.4 : 0.14)

  return {
    at: ahead(from.at, from.heading + (turn * BEAT) / 2, speed * BEAT),
    heading: from.heading + turn * BEAT,
    turn,
    speed,
    age: from.age + BEAT,
  }
}

/** The next `seconds` of swimming, one moment every BEAT. */
export function planSwim(from: Moment, seconds: number, waters: Waters): Moment[] {
  const plan = [from]
  let moment = from
  for (let beat = 1; beat * BEAT <= seconds + 1e-9; beat += 1) {
    moment = next(moment, waters, (beat - 1) * BEAT)
    plan.push(moment)
  }
  return plan
}

/** Where a plan has got to after so many seconds. After its end the koi hangs still. */
export function momentAt(plan: readonly Moment[], seconds: number): Moment {
  const beat = Math.min(plan.length - 1, Math.max(0, seconds / BEAT))
  const before = plan[Math.floor(beat)]
  const after = plan[Math.ceil(beat)]
  if (!before || !after) throw new Error('A plan has at least one moment')
  const part = beat - Math.floor(beat)
  const mix = (a: number, b: number) => a + (b - a) * part
  return {
    at: [mix(before.at[0], after.at[0]), mix(before.at[1], after.at[1])],
    heading: mix(before.heading, after.heading),
    turn: mix(before.turn, after.turn),
    speed: mix(before.speed, after.speed),
    age: mix(before.age, after.age),
  }
}
