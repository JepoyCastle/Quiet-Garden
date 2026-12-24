import type { PlotLayout } from '../../../lib/layouts/index.ts'
import { between, blob, closedPath, seededRandom } from '../../ground/shapes.ts'
import type { Area, Random } from '../../ground/shapes.ts'
import { rowsOf } from './frame.ts'
import { PERGOLA_TONES } from './tones.ts'

const { hedge, sky } = PERGOLA_TONES
const SPILL = 900

/** Rounded crowns side by side, filled in down to `floor`. */
function crowns(random: Random, area: Area, floor: number, size: number): string {
  let d = `M${area.left} ${area.bottom}H${area.right}V${floor}H${area.left}Z`
  for (let x = area.left; x < area.right; x += size * between(random, 0.7, 1.15)) {
    const reach = size * between(random, 0.7, 1.1)
    d += closedPath(blob(random, [x, between(random, area.top, area.bottom)], reach, reach * 0.8, 11, 0.09))
  }
  return d
}

const whole = Math.round

/** Clumps of leaves cut out in one piece: a few overlapping rounds, flatter below. */
function clumps(random: Random, area: Area, count: number, size: number): string {
  let d = ''
  for (let index = 0; index < count; index += 1) {
    const reach = size * between(random, 0.6, 1.25)
    const x = between(random, area.left, area.right)
    const y = between(random, area.top + reach * 0.75, area.bottom - reach * 0.6)
    const lobes = 5 + Math.floor(random() * 3)
    for (let lobe = 0; lobe < lobes; lobe += 1) {
      const along = (lobe / (lobes - 1)) * 2 - 1
      const across = whole(reach * between(random, 0.3, 0.46) * (1.1 - Math.abs(along) * 0.45))
      const down = whole(across * between(random, 0.66, 0.9))
      const middle = y - (1 - along * along) * reach * 0.24 + between(random, -4, 4)
      const turn = whole(between(random, -20, 20))
      d +=
        `M${whole(x + along * reach - across)} ${whole(middle)}` +
        `a${across} ${down} ${turn} 1 0 ${across * 2} 0a${across} ${down} ${turn} 1 0 ${-across * 2} 0Z`
    }
  }
  return d
}

/** Single leaves at the edge of the clumps. */
function flecks(random: Random, area: Area, count: number): string {
  let d = ''
  for (let index = 0; index < count; index += 1) {
    const [x, y] = [between(random, area.left, area.right), between(random, area.top + 14, area.bottom - 14)]
    const [dx, dy] = [between(random, -15, 15), between(random, 5, 12)]
    d +=
      `M${whole(x)} ${whole(y)}q${whole(dx * 0.8)} ${whole(-dy * 0.2)} ${whole(dx)} ${whole(dy)}` +
      `q${whole(-dx * 0.9)} ${whole(-dy * 0.1)} ${whole(-dx)} ${whole(-dy)}Z`
  }
  return d
}

/** Leaves that lie across a seam. Both strips draw the same ones, so nothing shows where they meet. */
function acrossSeam(seam: number, y: number, left: number, right: number) {
  const random = seededRandom(seam * 101 + 77)
  const area: Area = { left, right, top: y - 70, bottom: y + 70 }
  return { light: clumps(random, area, 13, 46), shade: clumps(random, area, 12, 42) }
}

export function GardenBehind({ layout }: { layout: PlotLayout }) {
  const { width, height, rise } = rowsOf(layout)
  const random = seededRandom(width + 3)
  const [left, right] = [-SPILL, width + SPILL]
  const bottom = height + 500
  const top = height * (layout === 'wide' ? 0.3 : 0.19)
  const seam = acrossSeam(0, height, left, right)
  const area: Area = { left, right, top: top + rise, bottom: height }
  return (
    <>
      <rect x={left} y={-700} width={right - left} height={bottom + 700} fill={hedge.base} />
      <rect x={left} y={-700} width={right - left} height={700 + top + 40} fill={sky.pale} />
      <path d={crowns(random, { left, right, top: top - 150, bottom: top - 96 }, bottom, 230)} fill={sky.haze} />
      <path d={crowns(random, { left, right, top: top - 24, bottom: top + 44 }, bottom, 120)} fill={hedge.far} />
      <path d={crowns(random, { left, right, top: top + 92, bottom: top + 150 }, bottom, 150)} fill={hedge.pale} />
      <path d={crowns(random, { left, right, top: top + 220, bottom: top + 290 }, bottom, 170)} fill={hedge.base} />
      <path d={clumps(random, { ...area, top: top + 60, bottom: top + 260 }, 30, 48)} fill={hedge.light} />
      <path d={clumps(random, area, layout === 'wide' ? 56 : 90, 56) + flecks(random, area, 220) + seam.light} fill={hedge.light} />
      <path d={clumps(random, area, layout === 'wide' ? 48 : 78, 48) + flecks(random, area, 200) + seam.shade} fill={hedge.shade} />
    </>
  )
}

interface HedgeStripProps {
  layout: PlotLayout
  index: number
  /** Leaves are not painted below this line, where a floor covers them. */
  to: number
}

/** The same hedge, one strip further down. */
export function HedgeStrip({ layout, index, to }: HedgeStripProps) {
  const { width, bandHeight } = rowsOf(layout)
  const random = seededRandom(width + 31 * index + 9)
  const [left, right] = [-SPILL, width + SPILL]
  const area: Area = { left, right, top: 0, bottom: to }
  const seams = [acrossSeam(index, 0, left, right)]
  if (to === bandHeight) seams.push(acrossSeam(index + 1, bandHeight, left, right))
  const count = to / 10
  const clip = `pergola-hedge-${index}`
  return (
    <>
      <clipPath id={clip}>
        <rect x={left} y={-1} width={right - left} height={bandHeight + 2} />
      </clipPath>
      <rect x={left} y={-1} width={right - left} height={bandHeight + 2} fill={hedge.base} />
      <g clipPath={`url(#${clip})`}>
        <path d={clumps(random, area, count, 56) + flecks(random, area, count * 5) + seams.map((seam) => seam.light).join('')} fill={hedge.light} />
        <path d={clumps(random, area, count * 0.85, 48) + flecks(random, area, count * 4) + seams.map((seam) => seam.shade).join('')} fill={hedge.shade} />
      </g>
    </>
  )
}
