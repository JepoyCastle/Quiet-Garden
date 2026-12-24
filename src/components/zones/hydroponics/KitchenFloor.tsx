import { PLUMBING, RACK } from '../../../lib/layouts/hydroponics.ts'
import type { PlotLayout } from '../../../lib/layouts/index.ts'
import { TONES } from '../../ground/palette.ts'
import { between, seededRandom, straightPath } from '../../ground/shapes.ts'
import type { Point } from '../../ground/shapes.ts'
import { board } from '../timber.ts'
import { FLOOR, rowsOf } from './frame.ts'
import { KITCHEN_TONES } from './tones.ts'

const { wood, floor, shade, cream, water, glass, lavender, clay } = KITCHEN_TONES
const { leaf } = TONES
const SPILL = 900

/** Worn clay tiles that close in towards the wall. */
function tilesOn(width: number, y: number) {
  const random = seededRandom(width + 91)
  const laid = { light: '', base: '', shade: '' }
  const onFloor = (across: number, at: number): Point => [width / 2 + across * (1 + (at - y) / 300), at]
  let row = y
  for (let deep = 17; row < y + 620; deep *= 1.3) {
    // Farther out than this even the widest window does not reach.
    const reach = (width / 2 + SPILL) / (1 + (row - y) / 300)
    for (let x = -Math.ceil(reach / 104) * 104; x < reach; x += 104) {
      const nudge = () => between(random, 1, 2.6)
      const tone = random() < 0.3 ? 'light' : random() < 0.7 ? 'base' : 'shade'
      laid[tone] += straightPath([
        onFloor(x + nudge(), row + nudge() * 0.6), onFloor(x + 104 - nudge(), row + nudge() * 0.6),
        onFloor(x + 104 - nudge(), row + deep - nudge() * 0.6), onFloor(x + nudge(), row + deep - nudge() * 0.6),
      ])
    }
    row += deep
  }
  return laid
}

/** Skirting board and floor; `y` is where they meet. */
export function KitchenFloor({ layout, y }: { layout: PlotLayout; y: number }) {
  const { width } = rowsOf(layout)
  const random = seededRandom(width + 97)
  const [left, right] = [-SPILL, width + SPILL]
  const laid = tilesOn(width, y)
  return (
    <>
      <rect x={left} y={y - 4} width={right - left} height={700} fill={floor.gap} />
      <path d={laid.shade} fill={floor.shade} />
      <path d={laid.base} fill={floor.base} />
      <path d={laid.light} fill={floor.light} />
      <path d={`M${left} ${y}H${right}V${y + 13}H${left}Z`} fill={shade} opacity={0.2} />
      <path d={board(random, { left, right, top: y - 24, bottom: y + 2 }, 0.8, 260)} fill={wood.light} />
      <path d={board(random, { left, right, top: y - 25, bottom: y - 19 }, 0.8, 260)} fill={wood.pale} />
    </>
  )
}

/** The big bottle that the pipe comes down into. Drawn around the pipe, so it stays in sight. */
export function Demijohn({ layout, y }: { layout: PlotLayout; y: number }) {
  const x = PLUMBING[layout].pipeX
  const { half } = RACK.pipe
  return (
    <g transform={`translate(${x} ${y + 38})`}>
      <path d="M-40 -2Q20 14 104 -4Q70 -22 30 -20Z" fill={shade} opacity={0.3} />
      <path d="M-13 -92L13 -92L14 -74C38 -68 50 -48 50 -28C50 -12 44 -2 38 1Q0 8 -38 1C-44 -2 -50 -12 -50 -28C-50 -48 -38 -68 -14 -74Z" fill={glass.light} />
      <path d="M-46 -40Q0 -34 46 -40C48 -32 48 -10 37 -2Q0 5 -37 -2C-48 -10 -48 -32 -46 -40Z" fill={water.base} />
      <path d="M-46 -40Q0 -34 46 -40C47 -34 47 -30 47 -27Q0 -18 -47 -27C-47 -31 -47 -35 -46 -40Z" fill={water.light} />
      <path d="M-46 -40Q0 -46 46 -40Q0 -34 -46 -40Z" fill={water.pale} />
      <path d={`M${-half - 1} -92H${half + 1}V-8H${-half - 1}Z`} fill={water.pale} opacity={0.75} />
      <path d="M-34 -52Q-28 -62 -20 -66L-17 -62Q-26 -56 -30 -46ZM-40 -30L-34 -32Q-35 -16 -30 -8L-34 -8Q-41 -16 -40 -30Z" fill={glass.pale} opacity={0.85} />
      <path d="M36 -52Q48 -34 42 -8L36 -4Q42 -30 36 -52Z" fill={glass.edge} opacity={0.6} />
      <path d="M-16 -97L16 -97L15 -87L-15 -87Z" fill={wood.shade} />
      <path d="M-16 -97L6 -97L5 -87L-15 -87Z" fill={wood.light} />
    </g>
  )
}

/** A willow basket with a cloth over its edge. */
function Basket({ at: [x, y] }: { at: Point }) {
  const weave = [0, 1, 2, 3]
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-56 -2Q10 14 98 -4L62 -20Z" fill={shade} opacity={0.3} />
      <path d="M-46 -48C-40 -98 40 -98 46 -48L39 -48C33 -88 -33 -88 -39 -48Z" fill={wood.deep} />
      <path d="M-46 -50C-40 -100 40 -100 46 -50L42 -50C36 -94 -36 -94 -42 -50Z" fill={wood.base} />
      <path d="M-44 -56C-40 -70 -28 -72 -20 -64C-12 -76 4 -76 10 -65C18 -74 38 -72 42 -56L40 -46H-42Z" fill={leaf.shade} />
      <path d="M-38 -56C-34 -66 -26 -67 -20 -58ZM-14 -58C-8 -70 2 -70 6 -59ZM14 -59C20 -68 32 -68 36 -56Z" fill={leaf.light} />
      <path d="M-58 -52Q0 -42 58 -52L48 -4Q0 6 -48 -4Z" fill={wood.shade} />
      <path
        d={weave
          .map((line) => {
            const [top, wide] = [-44 + line * 11, 56 - line * 2.4]
            return Array.from({ length: 7 }, (_, step) => {
              const from = -wide + ((step + (line % 2) * 0.5) * wide * 2) / 7.5
              return `M${Math.round(from)} ${top + 2}q7 -3 13 1v6q-6 2 -13 0Z`
            }).join('')
          })
          .join('')}
        fill={wood.light}
      />
      <path d="M-60 -54Q0 -44 60 -54L59 -46Q0 -36 -59 -46Z" fill={wood.base} />
      <path d="M-34 -54Q-14 -50 6 -51L10 -22Q-2 -14 -8 -22Q-18 -10 -26 -22L-30 -26Z" fill={cream.pale} />
      <path d="M-32 -38Q-12 -34 8 -36L8.5 -31Q-12 -29 -31 -33Z" fill={lavender.base} />
    </g>
  )
}

/** A clay crock with a lid, for whatever keeps best in the cool. */
function Crock({ at: [x, y] }: { at: Point }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-34 -2Q10 12 76 -4L40 -18Z" fill={shade} opacity={0.3} />
      <path d="M-30 -66C-42 -52 -42 -18 -30 -2Q0 6 30 -2C42 -18 42 -52 30 -66Z" fill={clay.base} />
      <path d="M-30 -66C-42 -52 -42 -18 -30 -2Q-20 1 -10 2C-22 -18 -22 -48 -10 -66Z" fill={clay.light} />
      <path d="M-37 -44Q0 -36 37 -44L38 -36Q0 -28 -38 -36Z" fill={cream.base} />
      <path d="M-34 -70Q0 -62 34 -70L32 -60Q0 -53 -32 -60Z" fill={clay.shade} />
      <path d="M-34 -71C-26 -80 26 -80 34 -71Q0 -61 -34 -71Z" fill={wood.light} />
      <path d="M-7 -78Q0 -88 7 -78Q0 -74 -7 -78Z" fill={wood.shade} />
    </g>
  )
}

const ON_THE_FLOOR: Record<PlotLayout, { basket: number; crock: number }> = {
  wide: { basket: 366, crock: 1254 },
  tall: { basket: 610, crock: 806 },
}

/** Whatever stands under the last shelf. */
export function UnderTheRack({ layout, shelf }: { layout: PlotLayout; shelf: number }) {
  const { basket, crock } = ON_THE_FLOOR[layout]
  const y = shelf + FLOOR
  return (
    <>
      <Basket at={[basket, y + 40]} />
      <Crock at={[crock, y + 34]} />
      <Demijohn layout={layout} y={y} />
    </>
  )
}
