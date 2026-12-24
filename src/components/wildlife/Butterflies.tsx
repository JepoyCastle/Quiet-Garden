import { useCallback, useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import type { Point } from '../../lib/layouts/index.ts'
import { seededRandom } from '../ground/shapes.ts'
import './Butterflies.css'
import { ButterflyArt } from './ButterflyArt.tsx'
import { planFlight, poseAt } from './flight.ts'
import type { Flight, Pose } from './flight.ts'
import { isWithin, onScrollSettled, toScene, units, usePointerNearby, visibleArea } from './view.ts'
import type { Sheet } from './view.ts'

const PAIR = [0, 1]

/** Units per second, drifting along and startled. */
const PACE = 60
const HURRY = 130

/** A pointer this near, in scene units, makes one flutter off. */
const SHY = 74

/** Wings beat quickly in the air and open and close slowly on a flower. */
const RESTING_BEAT = 0.22

interface Flier {
  node: HTMLElement
  flight: Flight
  motion: Animation | null
  /** The flower it is on or on its way to. */
  goal: Point | null
  timer: number
  /** When it may be startled again, on the page's clock. */
  calmAt: number
}

const pose = ({ at: [x, y], lean }: Pose) =>
  `translate(${units(x)}, ${units(y)}) rotate(${lean.toFixed(1)}deg)`

const whereIs = ({ flight, motion }: Flier) => poseAt(flight, Number(motion?.currentTime ?? 0) / 1000)

interface ButterfliesProps {
  sheet: Sheet
  land: RefObject<HTMLElement | null>
  blooms: readonly Point[]
  /** They are out by day and in dry weather. */
  out: boolean
  still: boolean
}

/** Two butterflies that wander from flower to flower and rest on the ones in full bloom. */
export function Butterflies({ sheet, land, blooms, out, still }: ButterfliesProps) {
  const { root, plot } = sheet
  const layer = useRef<HTMLDivElement>(null)
  const flowers = useRef(blooms)
  const startle = useRef<(at: Point) => void>(() => {})

  useEffect(() => {
    flowers.current = blooms
  }, [blooms])

  useEffect(() => {
    if (!out) return
    const random = seededRandom(515)
    const between = (low: number, high: number) => low + random() * (high - low)
    /** Where they may be: in the window, clear of its edges, the title and the bar at its foot. */
    const airspace = () => {
      const view = visibleArea({ root, plot })
      const { left, top, right, bottom } = view ?? { left: 0, top: 0, right: plot.width, bottom: plot.height }
      const [wide, high] = [right - left, bottom - top]
      return {
        left: Math.max(20, left + wide * 0.05),
        top: top + high * 0.2,
        right: Math.min(plot.width - 20, right - wide * 0.05),
        bottom: bottom - high * 0.14,
      }
    }
    const somewhere = (): Point => {
      const { left, top, right, bottom } = airspace()
      return [between(left, right), between(top, bottom)]
    }

    const fliers = Array.from(layer.current?.children ?? [], (node): Flier => {
      const start: Pose = { at: somewhere(), lean: 0 }
      return {
        node: node as HTMLElement,
        flight: { seconds: 1, poses: [start] },
        motion: null,
        goal: null,
        timer: 0,
        calmAt: 0,
      }
    })

    /** Flowers in sight that neither of them is on or flying to. */
    function freeFlowers(): Point[] {
      const space = airspace()
      const taken = fliers.map(({ goal }) => goal?.join())
      return flowers.current.filter(
        (flower) => isWithin(space, flower, 30) && !taken.includes(flower.join()),
      )
    }

    const sitOn = ([x, y]: Point): Point => [x + between(-12, 12), y + between(-10, 6)]

    if (still) {
      fliers.forEach((flier) => {
        const flower = freeFlowers()[0]
        flier.goal = flower ?? null
        flier.node.style.transform = pose({ at: flower ? sitOn(flower) : whereIs(flier).at, lean: 14 })
      })
      return
    }

    function beat({ node }: Flier, rate: number) {
      for (const wings of node.getAnimations({ subtree: true })) {
        if (wings instanceof CSSAnimation) wings.updatePlaybackRate(rate)
      }
    }

    function fly(flier: Flier, to: Point, pace: number) {
      window.clearTimeout(flier.timer)
      flier.flight = planFlight(whereIs(flier), to, pace, random)
      const before = flier.motion
      flier.motion = flier.node.animate(
        flier.flight.poses.map((step) => ({ transform: pose(step) })),
        { duration: flier.flight.seconds * 1000, fill: 'forwards' },
      )
      before?.cancel()
      beat(flier, 1)
      flier.motion.onfinish = () => settle(flier)
    }

    function settle(flier: Flier) {
      if (flier.goal) beat(flier, RESTING_BEAT)
      const rest = flier.goal ? between(4500, 9000) : between(0, 500)
      flier.timer = window.setTimeout(() => moveOn(flier), rest)
    }

    function moveOn(flier: Flier) {
      const free = freeFlowers()
      const flower = random() < 0.62 ? free[Math.floor(random() * free.length)] : undefined
      flier.goal = flower ?? null
      fly(flier, flower ? sitOn(flower) : somewhere(), PACE)
    }

    startle.current = (pointer) => {
      for (const flier of fliers) {
        const { at } = whereIs(flier)
        const [dx, dy] = [at[0] - pointer[0], at[1] - pointer[1]]
        if (Math.hypot(dx, dy) > SHY || performance.now() < flier.calmAt) continue
        flier.calmAt = performance.now() + 1800
        flier.goal = null
        const { left, top, right } = airspace()
        const away = (dx < 0 ? -1 : 1) * between(70, 130)
        const x = at[0] + away
        fly(
          flier,
          [x < left || x > right ? at[0] - away : x, Math.max(top - 60, at[1] - between(110, 170))],
          HURRY,
        )
      }
    }

    /** After scrolling on, the ones left behind follow from just outside the window. */
    const stopWatching = onScrollSettled(land.current, () => {
      const view = visibleArea({ root, plot })
      if (!view) return
      for (const flier of fliers) {
        const { at, lean } = whereIs(flier)
        if (isWithin(view, at, 40)) continue
        const x = random() < 0.5 ? Math.max(-40, view.left - 40) : Math.min(plot.width + 40, view.right + 40)
        flier.motion?.cancel()
        flier.motion = null
        flier.flight = { seconds: 1, poses: [{ at: [x, between(view.top, view.bottom)], lean }] }
        moveOn(flier)
      }
    })
    fliers.forEach(moveOn)

    return () => {
      startle.current = () => {}
      stopWatching()
      // They stay where they are while they fade away.
      for (const flier of fliers) {
        window.clearTimeout(flier.timer)
        flier.node.style.transform = pose(whereIs(flier))
        flier.motion?.cancel()
      }
    }
  }, [root, plot, land, out, still])

  const look = useCallback(
    (clientX: number, clientY: number) => {
      const at = toScene({ root, plot }, clientX, clientY)
      if (at) startle.current(at)
    },
    [root, plot],
  )
  usePointerNearby(land, out && !still, look)

  return (
    <div ref={layer} className="wild-group" data-out={out}>
      {PAIR.map((index) => (
        <div key={index} className="butterfly">
          <ButterflyArt index={index} />
        </div>
      ))}
    </div>
  )
}
