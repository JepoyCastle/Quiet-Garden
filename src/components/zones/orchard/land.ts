import { LAYOUTS } from '../../../lib/layouts/index.ts'
import type { PlotLayout } from '../../../lib/layouts/index.ts'
import type { Point } from '../../ground/shapes.ts'

/** One step of the hillside: a grassy bank along the top, and trees standing on the level below. */
export interface Step {
  /** Where its upper lip runs, more or less level. */
  top: number
  bottom: number
  /** Where trees stand on it. */
  feet: Point[]
  /** Flat stones of the path that lie on this step. */
  stones: Point[]
  /** Where feet have worn the grass thin, as far as the first stone of the next step. */
  track: Point[]
  seed: number
}

export interface Land {
  width: number
  /** The skyline of the orchard's own hill, from left to right. */
  crest: Point[]
  steps: Step[]
  tree: { at: Point; size: number }
  basket: Point
  boulders: Point[]
}

/** What lies in front of the last trees, for windows that show more than the scene. */
const FOREGROUND = 1200

/** Stones lie about this far apart. */
const STRIDE = 60

/** Every bank starts this much above the scene or band it belongs to, to cover what ends there. */
const LIP = 10

type Plan = Omit<Land, 'steps' | 'width'> & {
  /** Where each bank runs. The last one is the front edge of the scene. */
  banks: number[]
  stones: Point[]
  /** Where the path goes on below the scene, winding from gap to gap between the trees. */
  onwards: (y: number) => Point
}

const PLANS: Record<PlotLayout, Plan> = {
  wide: {
    crest: [
      [-960, 330], [-520, 286], [-120, 250], [280, 224], [700, 212], [1120, 222], [1500, 236],
      [1900, 262], [2560, 340],
    ],
    banks: [200, 494, 742, 1000 - LIP],
    stones: [
      [1100, 246], [1092, 304], [1102, 364], [1088, 428], [1050, 488], [990, 540], [930, 594],
      [900, 652], [902, 712], [936, 772], [1000, 826], [1058, 882], [1086, 944],
    ],
    onwards: (y) => [1064 + 38 * Math.sin(((y - 300) / 720) * Math.PI * 2), y],
    tree: { at: [1512, 398], size: 132 },
    basket: [1500, 912],
    boulders: [[66, 604], [128, 622]],
  },
  tall: {
    crest: [
      [-960, 330], [-420, 262], [-60, 226], [240, 204], [520, 196], [800, 210], [1120, 236],
      [1500, 280], [1860, 340],
    ],
    banks: [190, 676, 1136, 1600 - LIP],
    stones: [
      [340, 226], [352, 284], [338, 344], [366, 404], [436, 454], [510, 500], [554, 558], [560, 620],
      [532, 682], [460, 734], [380, 780], [340, 836], [352, 898], [410, 950], [492, 994], [550, 1048],
      [558, 1108], [530, 1168], [458, 1214], [374, 1256], [338, 1314], [368, 1374], [448, 1418],
      [528, 1466], [586, 1542],
    ],
    onwards: (y) => {
      const turn = ((y - 280) / 660) * Math.PI * 2
      // Shorter steps where it crosses over, so that the stones stay evenly spaced.
      return [450 - 150 * Math.cos(turn), y + 16 * Math.sin(turn * 2)]
    },
    tree: { at: [782, 336], size: 104 },
    basket: [838, 372],
    boulders: [[78, 604], [130, 618]],
  },
}

function stepsBetween(banks: number[], feet: readonly Point[], stones: readonly Point[], seed: number): Step[] {
  return banks.slice(0, -1).map((top, index) => {
    const bottom = banks[index + 1] ?? top
    const within = ([, y]: Point) => y >= top && y < bottom
    const next = stones.find(([, y]) => y >= bottom)
    const own = stones.filter(within)
    return {
      top,
      bottom,
      feet: feet.filter(within),
      stones: own,
      track: next ? [...own, next] : own,
      seed: seed + index * 31,
    }
  })
}

/** The path below the scene. y counts from the scene's front edge, through all the bands. */
function stonesBelow(layout: PlotLayout, from: number, to: number): Point[] {
  const first = Math.floor(from / STRIDE) - 1
  const strides = Array.from({ length: Math.ceil((to - from) / STRIDE) + 3 }, (_, index) => first + index)
  return strides
    .map((n): Point => {
      const [x, y] = PLANS[layout].onwards(4 + n * STRIDE)
      return [x + Math.sin(n * 2.7) * 7, y]
    })
    .filter(([, y]) => y >= from && y < to)
}

const moved = (points: readonly Point[], dy: number) => points.map(([x, y]): Point => [x, y + dy])

/** Grass in front of the last bank, where the path loses itself. */
function foreground(top: number, stones: Point[], seed: number): Step {
  return { top, bottom: top + FOREGROUND, feet: [], stones, track: stones, seed: seed + 17 }
}

export function landOf(layout: PlotLayout, extended: boolean): Land {
  const { banks, stones, onwards, ...plan } = PLANS[layout]
  const { width, height, slots } = LAYOUTS.orchard[layout]
  const beyond = moved(stonesBelow(layout, -LIP, 230), height)
  const steps = stepsBetween(banks, slots, [...stones, ...beyond], width)
  const front = banks[banks.length - 1] ?? 0
  return { ...plan, width, steps: extended ? steps : [...steps, foreground(front, beyond, width)] }
}

/** The stretch of hillside in the nth band. */
export function bandSteps(layout: PlotLayout, index: number, last: boolean): Step[] {
  const { band, width } = LAYOUTS.orchard[layout]
  const above = index * band.height
  const seed = width + 1009 * (index + 1)
  const front = band.height - LIP
  // Between the rows of a tall band there is room for one more bank.
  const banks = layout === 'wide' ? [-LIP, front] : [-LIP, 348, front]
  const stones = moved(stonesBelow(layout, above - LIP, above + band.height + 230), -above)
  const steps = stepsBetween(banks, band.slots, stones, seed)
  return last ? [...steps, foreground(front, stones.filter(([, y]) => y >= front), seed)] : steps
}
