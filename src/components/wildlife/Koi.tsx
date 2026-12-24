import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import type { Point, ZoneLayout } from '../../lib/layouts/index.ts'
import { seededRandom } from '../ground/shapes.ts'
import { basinAround, depthAt, placeInWater } from './basin.ts'
import type { Basin } from './basin.ts'
import './Koi.css'
import { KOI_LENGTH, KoiArt } from './KoiArt.tsx'
import { BEAT, momentAt, planSwim, SLANT } from './swim.ts'
import type { Fright, Moment } from './swim.ts'
import type { Taps } from './taps.ts'
import { isWithin, onScrollSettled, units, visibleArea } from './view.ts'
import type { Sheet } from './view.ts'

const SCHOOL = [0, 1, 2]

/** Every plan reaches a good deal further than it is followed, so there is always a next one. */
const PLANNED_SECONDS = 9
const FOLLOWED_SECONDS = 6

/** Koi this near to a tap get out of its way. */
const SHY = 230

/** Out of the window by this much, a koi may just as well turn up somewhere else. */
const GONE = 140

interface Swimmer {
  node: HTMLElement
  temper: number
  plan: Moment[]
  motion: Animation | null
  timer: number
}

const pose = ({ at: [x, y], heading }: Moment) =>
  `translate(${units(x)}, ${units(y)}) scaleY(${SLANT}) rotate(${heading.toFixed(1)}deg)`

const secondsInto = ({ motion }: Swimmer) => Number(motion?.currentTime ?? 0) / 1000

interface KoiProps {
  sheet: Sheet
  basin: Basin
  land: RefObject<HTMLElement | null>
  taps: Taps
  still: boolean
}

/**
 * Three koi, however large the pond grows: they live where the visitor is looking. Each swims a
 * few planned seconds as one compositor animation, then the plan is carried on from right there.
 */
export function Koi({ sheet, basin, land, taps, still }: KoiProps) {
  const school = useRef<HTMLDivElement>(null)
  /** Where they were when the pond last changed; one more strip of it should not move them. */
  const lastSeen = useRef<{ plot: ZoneLayout; koi: Moment[] } | null>(null)
  const { root, plot } = sheet

  useEffect(() => {
    const random = seededRandom(2024)
    const homes: Point[] = []

    /** A roomy place in sight, away from where the others were put. */
    function findHome(): Point {
      const everywhere = { left: 0, top: 0, right: plot.width, bottom: plot.height }
      const window = visibleArea({ root, plot }) ?? everywhere
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const spot = placeInWater(basin, window, KOI_LENGTH * 0.8, random)
        const free = spot && homes.every((at) => Math.hypot(at[0] - spot[0], at[1] - spot[1]) > 260)
        if (free) return spot
      }
      return placeInWater(basin, basin.bounds, KOI_LENGTH * 0.6, random) ?? [plot.width / 2, plot.height / 2]
    }

    function release(): Moment {
      const at = findHome()
      homes.push(at)
      if (homes.length >= SCHOOL.length) homes.shift()
      return { at, heading: random() * 360, turn: 0, speed: 30, age: random() * 60 }
    }

    const known = lastSeen.current?.plot === plot ? lastSeen.current.koi : []
    const swimmers = Array.from(school.current?.children ?? [], (node, index): Swimmer => {
      const before = known[index]
      return {
        node: node as HTMLElement,
        temper: 0.13 + index * 0.31,
        plan: [before && depthAt(basin, before.at) > 0 ? before : release()],
        motion: null,
        timer: 0,
      }
    })

    if (still) {
      for (const { node, plan } of swimmers) node.style.transform = pose(momentAt(plan, 0))
      return
    }

    function swim(koi: Swimmer, from: Moment, fright: Fright | null) {
      window.clearTimeout(koi.timer)
      const others = swimmers
        .filter((other) => other !== koi)
        .map((other) => ({ plan: other.plan, start: secondsInto(other) }))
      koi.plan = planSwim(from, PLANNED_SECONDS, {
        basin: basinAround(basin, from.at, 620),
        length: KOI_LENGTH,
        temper: koi.temper,
        fright,
        others: (seconds) => others.map(({ plan, start }) => momentAt(plan, start + seconds).at),
      })
      const before = koi.motion
      koi.motion = koi.node.animate(
        koi.plan.map((moment) => ({ transform: pose(moment) })),
        { duration: (koi.plan.length - 1) * BEAT * 1000, fill: 'forwards' },
      )
      before?.cancel()
      koi.timer = window.setTimeout(() => carryOn(koi), FOLLOWED_SECONDS * 1000)
    }

    function carryOn(koi: Swimmer) {
      const here = momentAt(koi.plan, secondsInto(koi))
      const window = visibleArea({ root, plot })
      if (!window || isWithin(window, here.at, GONE)) return swim(koi, here, null)
      const home = release()
      if (isWithin(window, home.at, 0)) {
        koi.node.firstElementChild?.animate([{ opacity: 0 }, {}], { duration: 2400, easing: 'ease' })
        swim(koi, home, null)
      } else swim(koi, here, null)
    }

    const stopListening = taps.listen((tap) => {
      for (const koi of swimmers) {
        const here = momentAt(koi.plan, secondsInto(koi))
        const apart = Math.hypot(here.at[0] - tap[0], (here.at[1] - tap[1]) / SLANT)
        if (apart < SHY) swim(koi, here, { from: tap, age: here.age })
      }
    })
    const stopWatching = onScrollSettled(land.current, () => swimmers.forEach(carryOn))
    swimmers.forEach(carryOn)

    return () => {
      stopListening()
      stopWatching()
      const koi = swimmers.map((swimmer) => momentAt(swimmer.plan, secondsInto(swimmer)))
      lastSeen.current = { plot, koi }
      for (const { timer, motion } of swimmers) {
        window.clearTimeout(timer)
        motion?.cancel()
      }
    }
  }, [root, plot, basin, land, taps, still])

  return (
    <div ref={school} className="contents">
      {SCHOOL.map((index) => (
        <div key={index} className="koi">
          <KoiArt index={index} />
        </div>
      ))}
    </div>
  )
}
