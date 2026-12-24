import { clipOf, drawTiny, endsBefore, stretchOf } from './compositions.ts'
import type { Composition } from './compositions.ts'
import { carryOn } from './onward.ts'
import { TONES } from './palette.ts'
import {
  between,
  blob,
  closedPath,
  handCut,
  isInside,
  scatter,
  seededRandom,
  shifted,
  tuft,
  walk,
} from './shapes.ts'
import type { Area, Point, Random } from './shapes.ts'

function boundsOf(points: readonly Point[]): Area {
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) }
}

function areaOf(bounds: Area): number {
  return (bounds.right - bounds.left) * (bounds.bottom - bounds.top)
}

function dabs(random: Random, bed: Point[], perUnit: number, size: number): string {
  const bounds = boundsOf(bed)
  return scatter(random, bounds, areaOf(bounds) * perUnit, size, (point) => isInside(point, bed))
    .map((centre) => {
      const [across, down] = [size * between(random, 0.6, 1.3), size * between(random, 0.16, 0.34)]
      return closedPath(blob(random, centre, across, down, 7, 0.28))
    })
    .join('')
}

function crumbs(composition: Composition, random: Random, bed: Point[], perUnit: number): string {
  const bounds = boundsOf(bed)
  return scatter(random, bounds, areaOf(bounds) * perUnit, 13, (point) => isInside(point, bed))
    .map((centre) => {
      const [across, down] = [between(random, 1.8, 4.6), between(random, 1.3, 2.9)]
      return drawTiny(composition, random, centre, across, down, 5, 0.25)
    })
    .join('')
}

/** Grass leaning over the cut edge, so the soil never ends in a hard line. */
function fringe(
  random: Random,
  edge: readonly Point[],
  chance: number,
  tall: number,
  { closed = true, grows = () => true }: { closed?: boolean; grows?: (foot: Point) => boolean } = {},
): string {
  return walk(edge, 13, closed)
    .filter(() => random() < chance)
    .map(([x, y]) => {
      const foot: Point = [x + between(random, -4, 4), y + between(random, 2, 8)]
      const grass = tuft(random, foot, tall * between(random, 0.7, 1.3))
      return grows(foot) ? grass : ''
    })
    .join('')
}

/** One bed of soil, darkest where the turf casts its shadow at the back. */
function drawBed(composition: Composition, random: Random, bed: Point[]) {
  const edge = handCut(bed, random, 3.5, 30)
  return {
    rim: closedPath(shifted(edge, 2, 6)),
    outline: closedPath(edge),
    shade: closedPath(shifted(edge, 4, 9)),
    base: closedPath(shifted(edge, 9, 19)),
    lightDabs: dabs(random, edge, 0.00016, 62),
    darkDabs: dabs(random, edge, 0.00013, 54),
    darkCrumbs: crumbs(composition, random, edge, 0.00032),
    paleCrumbs: crumbs(composition, random, edge, 0.00034),
    grass: [
      fringe(random, edge, 0.5, 15),
      fringe(random, edge, 0.4, 13),
      fringe(random, edge, 0.22, 12),
    ] as const,
  }
}

/** How far above the seam the edges of the scene start to follow the lines that run on. */
const HANDOVER = 110

/** The mown lawn and the soil beds cut into it. */
export function Beds({ composition }: { composition: Composition }) {
  const { width, seed, lawn, beds, onward } = composition
  const random = seededRandom(seed + 5)
  const { top, bottom, share } = stretchOf(composition, 200, 80)
  const strip = onward?.from !== undefined
  const cut = onward ? onward.until - (strip ? 0 : HANDOVER) : Infinity

  // A strip is handed exact lines; the scene is cut by hand and then joins them.
  const ownEdge = strip ? lawn : handCut(lawn, random, 7, 46)
  const lawnEdge = onward && !strip ? carryOn(ownEdge, cut, onward.lawn.right, onward.lawn.left) : ownEdge
  const inLawn = (point: Point) => isInside(point, lawn)
  const lawnArea: Area = { left: 0, top, right: width, bottom }

  const lawnDabs = (count: number, reach: number) =>
    scatter(random, lawnArea, Math.round(count * share), reach, inLawn)
      .map((centre) => {
        const [across, down] = [reach * between(random, 0.6, 1.4), reach * between(random, 0.12, 0.3)]
        const dab = closedPath(blob(random, centre, across, down, 9, 0.26))
        return endsBefore(composition, centre[1], down * 1.26) ? dab : ''
      })
      .join('')
  const bigDabs = (count: number, reach: number) => (strip ? '' : lawnDabs(count, reach))

  // The first sun reaches over the wall and falls along the path.
  const sunlit = () =>
    composition.sunlit
      .map(([x, y]) => {
        const centre: Point = [x - between(random, 10, 90), y]
        return closedPath(blob(random, centre, between(random, 120, 230), between(random, 40, 66), 11, 0.2))
      })
      .join('')

  const beyond = seededRandom(seed + 6)
  const edgeGrass = (chance: number, tall: number) =>
    fringe(random, ownEdge, chance, tall, { grows: ([, y]) => y < cut && (!strip || y > top) }) +
    (onward && !strip
      ? fringe(beyond, lawnEdge, chance, tall, { grows: ([, y]) => y >= cut && y < onward.until })
      : '')

  const light = sunlit()
  const big = { light: bigDabs(40, 110), shade: bigDabs(34, 90) }
  const pale = lawnDabs(90, 26)
  const grass = { base: edgeGrass(0.7, 18), pale: edgeGrass(0.35, 15) }
  const soil = beds.map((bed) => drawBed(composition, random, bed))
  const all = (layer: Exclude<keyof (typeof soil)[number], 'grass'>) => soil.map((bed) => bed[layer]).join('')
  const allGrass = (tone: 0 | 1 | 2) => soil.map((bed) => bed.grass[tone]).join('')
  const clip = `lawn-beds-${seed}`

  return (
    <g>
      <g clipPath={clipOf(composition, 'lawn')}>
        <path
          d={closedPath(lawnEdge)}
          fill={TONES.lawn.base}
          stroke={TONES.lawn.light}
          strokeOpacity={0.5}
          strokeWidth={34}
          strokeLinejoin="round"
          paintOrder="stroke"
        />
        <path d={big.light + (onward?.sward.light ?? '')} fill={TONES.lawn.light} opacity={0.75} />
        <path d={big.shade + (onward?.sward.shade ?? '')} fill={TONES.lawn.shade} opacity={0.55} />
      </g>
      <path d={light} fill={TONES.lawn.sunlit} opacity={0.4} />
      <path d={pale} fill={TONES.lawn.pale} opacity={0.7} />
      <path d={grass.base} fill={TONES.lawn.base} />
      <path d={grass.pale} fill={TONES.lawn.pale} />

      <clipPath id={clip}>
        <path d={all('outline')} />
      </clipPath>
      <path d={all('rim')} fill={TONES.lawn.pale} />
      <path d={all('outline')} fill={TONES.soil.deep} />
      <g clipPath={`url(#${clip})`}>
        <path d={all('shade')} fill={TONES.soil.shade} />
        <path d={all('base')} fill={TONES.soil.base} />
        <path d={all('lightDabs')} fill={TONES.soil.light} opacity={0.6} />
        <path d={all('darkDabs')} fill={TONES.soil.shade} opacity={0.42} />
        <path d={all('darkCrumbs')} fill={TONES.soil.deep} opacity={0.5} />
        <path d={all('paleCrumbs')} fill={TONES.soil.pale} opacity={0.7} />
      </g>
      <path d={allGrass(0)} fill={TONES.lawn.shade} />
      <path d={allGrass(1)} fill={TONES.lawn.base} />
      <path d={allGrass(2)} fill={TONES.lawn.pale} />
    </g>
  )
}
