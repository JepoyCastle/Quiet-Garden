import { drawTiny, endsBefore, stretchOf } from './compositions.ts'
import type { Composition, Scene } from './compositions.ts'
import { TONES } from './palette.ts'
import { between, blob, closedPath, isInside, scatter, seededRandom, tuft, walk } from './shapes.ts'
import type { Area, Point } from './shapes.ts'

const near = ([x, y]: Point, [ox, oy]: Point, reachX: number, reachY: number) =>
  Math.hypot((x - ox) / reachX, (y - oy) / reachY) < 1

interface GroundCoverProps {
  composition: Composition
  pond?: Scene['pond']
  /** Where plants stand; pebbles would only end up under their pots. */
  slots: readonly Point[]
}

/** Small living things between the plants: grass tufts, clover, creeping carpets, pebbles. */
export function GroundCover({ composition, pond, slots }: GroundCoverProps) {
  const { width, seed, lawn, beds, path } = composition
  const random = seededRandom(seed + 37)
  const { top, bottom, share } = stretchOf(composition, 230, 60)
  const area: Area = { left: 10, top, right: width - 10, bottom }
  const trail = walk(path, 24)
  const tiny = (at: Point, across: number, down: number, corners: number, wobble: number) =>
    drawTiny(composition, random, at, across, down, corners, wobble)
  const strew = (count: number, gap: number, accept: (point: Point) => boolean) =>
    scatter(random, area, Math.round(count * share), gap, accept)

  const inBed = (point: Point) => beds.some((bed) => isInside(point, bed))
  const onPath = (point: Point, reach: number) => trail.some((stone) => near(point, stone, reach, reach * 0.7))
  const inPond = (point: Point) =>
    pond !== undefined && near(point, pond.at, 188 * pond.scale, 98 * pond.scale)
  const underPlant = (point: Point) => slots.some((spot) => near(point, spot, 92, 52))
  const onLawn = (point: Point) =>
    isInside(point, lawn) && !inBed(point) && !onPath(point, 48) && !inPond(point)

  const tufts = (count: number, tall: number) =>
    strew(count, 34, onLawn)
      .map((point) => {
        const grass = tuft(random, point, tall * between(random, 0.7, 1.3))
        return endsBefore(composition, point[1], 4) ? grass : ''
      })
      .join('')

  const patches = strew(26, 110, onLawn).map(([x, y]) => ({
    fits: endsBefore(composition, y, 18),
    leaves: Array.from({ length: 13 }, () =>
      tiny([x + between(random, -30, 30), y + between(random, -11, 11)], 5, 3.4, 6, 0.16),
    ).join(''),
    blossoms: Array.from({ length: Math.floor(random() * 5) }, () =>
      tiny([x + between(random, -24, 24), y + between(random, -13, 7)], 3.3, 2.9, 6, 0.14),
    ).join(''),
  }))
  const clover = patches.filter(({ fits }) => fits)

  const carpets = composition.carpets.map(({ at: [x, y], reach: [across, down], sage, blooming }) => {
    const leaves = (count: number, size: number, lift: number) =>
      Array.from({ length: count }, () => {
        const angle = random() * Math.PI * 2
        const out = Math.sqrt(random())
        const spot: Point = [
          x + Math.cos(angle) * out * across * 0.94,
          y + Math.sin(angle) * out * down * 0.9 - lift,
        ]
        return tiny(spot, size * between(random, 0.7, 1.2), size * 0.62, 5, 0.2)
      }).join('')
    const amount = (across * down) / 60
    return {
      sage: sage === true,
      shadow: closedPath(blob(random, [x + 4, y + 7], across, down, 13, 0.1)),
      base: closedPath(blob(random, [x, y], across, down, 15, 0.12)),
      light: closedPath(blob(random, [x - across * 0.1, y - down * 0.2], across * 0.76, down * 0.66, 13, 0.18)),
      darkLeaves: leaves(amount, 4.4, 0),
      paleLeaves: leaves(amount * 1.5, 4, 3),
      blossoms: blooming ? leaves(amount * 0.5, 3, 5) : '',
    }
  })

  type Layer = Exclude<keyof (typeof carpets)[number], 'sage'>
  const joined = (layer: Layer, sage?: boolean) =>
    carpets
      .filter((carpet) => sage === undefined || carpet.sage === sage)
      .map((carpet) => carpet[layer])
      .join('')

  const pebbles = [
    ...strew(46, 26, (point) => onPath(point, 74) && !onPath(point, 42) && !inPond(point)),
    ...strew(26, 60, (point) => inBed(point) && !underPlant(point)),
  ].map((centre) => {
    const size = between(random, 3.4, 8)
    const below: Point = [centre[0] + 1.5, centre[1] + size * 0.36]
    return {
      shade: closedPath(blob(random, below, size * 1.08, size * 0.66, 7, 0.1)),
      top: closedPath(blob(random, centre, size, size * 0.6, 7, 0.13)),
    }
  })

  return (
    <g>
      <path d={tufts(120, 17)} fill={TONES.lawn.deep} opacity={0.75} />
      <path d={tufts(120, 14)} fill={TONES.lawn.pale} />
      <path d={clover.map(({ leaves }) => leaves).join('')} fill={TONES.leaf.light} />
      <path d={clover.map(({ blossoms }) => blossoms).join('')} fill={TONES.petal.white} />
      <path d={pebbles.map(({ shade }) => shade).join('')} fill={TONES.stone.gap} opacity={0.6} />
      <path d={pebbles.map(({ top }) => top).join('')} fill={TONES.stone.light} />
      <path d={joined('shadow')} fill={TONES.soil.deep} opacity={0.45} />
      {[false, true].map((sage) => {
        const tones = sage ? TONES.sage : TONES.leaf
        return (
          <g key={String(sage)}>
            <path d={joined('base', sage)} fill={tones.shade} opacity={0.75} />
            <path d={joined('light', sage)} fill={tones.base} />
            <path d={joined('darkLeaves', sage)} fill={tones.shade} opacity={0.6} />
            <path d={joined('paleLeaves', sage)} fill={tones.light} />
          </g>
        )
      })}
      <path d={joined('blossoms')} fill={TONES.petal.cream} />
    </g>
  )
}
