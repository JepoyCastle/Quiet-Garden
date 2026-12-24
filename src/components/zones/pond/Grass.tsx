import { TONES } from '../../ground/palette.ts'
import { between, blob, closedPath, isInside, scatter, seededRandom, tuft } from '../../ground/shapes.ts'
import type { Area, Point } from '../../ground/shapes.ts'
import { fits, outset } from './stretch.ts'
import type { Stretch } from './stretch.ts'

const BEYOND = 900

/** Meadow as far as any window can see, with greener, damper grass around the water. */
export function Grass({ stretch }: { stretch: Stretch }) {
  const { width, top, bottom, water, joins, runsOn, seed } = stretch
  const random = seededRandom(seed + 7)
  const area: Area = { left: -BEYOND, top, right: width + BEYOND, bottom }
  const size = ((area.right - area.left) * (bottom - top)) / 1e6
  const damp = outset(stretch, random, 74)
  const dry = (point: Point) => !isInside(point, water)
  const meadow = (point: Point) => !isInside(point, damp)
  const lawn = (point: Point) => isInside(point, damp) && dry(point)

  const patches = (
    perUnit: number,
    [low, high]: Point,
    flatness: number,
    gap: number,
    accept: (point: Point) => boolean,
    within = area,
  ) =>
    scatter(random, within, size * perUnit, gap, accept)
      .map((centre) => ({ centre, across: between(random, low, high) }))
      .map(({ centre, across }) => ({ centre, across, down: across * flatness * between(random, 0.7, 1.3) }))
      .filter(({ centre, down }) => fits(stretch, centre[1], down * 1.3, down * 1.3))
      .map(({ centre, across, down }) => closedPath(blob(random, centre, across, down, 9, 0.24)))
      .join('')

  // Only what is near the pond is seen up close.
  const near: Area = {
    left: -320,
    top: Math.max(top, -160),
    right: width + 320,
    bottom: Math.min(bottom, stretch.height + 90),
  }
  const tufts = (count: number, tall: number, accept: (point: Point) => boolean, within: Area) =>
    scatter(random, within, count, 30, accept)
      .filter(([, y]) => fits(stretch, y, 28, 2))
      .map((point) => tuft(random, point, tall * between(random, 0.7, 1.25)))
      .join('')
  const share = (near.bottom - near.top) / 1000
  const flowers = scatter(random, near, 40 * share, 90, dry)
    .filter(([, y]) => fits(stretch, y, 16, 16))
    .flatMap(([x, y]) =>
      Array.from({ length: 2 + Math.floor(random() * 4) }, () =>
        closedPath(blob(random, [x + between(random, -24, 24), y + between(random, -10, 10)], 3.1, 2.5, 4, 0.12)),
      ),
    )
    .join('')

  // A window may show more than the drawing reckons with, but never across a seam.
  const [from, to] = [joins ? top : top * 3, runsOn ? bottom : bottom + 2000]

  return (
    <g>
      <rect
        x={-BEYOND * 3}
        y={from}
        width={width + BEYOND * 6}
        height={to - from}
        fill={TONES.meadow.base}
      />
      <path d={patches(4.6, [150, 360], 0.24, 190, meadow)} fill={TONES.meadow.shade} opacity={0.5} />
      <path d={patches(4.6, [140, 340], 0.24, 190, meadow)} fill={TONES.meadow.light} opacity={0.75} />
      <path d={patches(2, [150, 300], 0.24, 260, meadow)} fill={TONES.meadow.pale} opacity={0.5} />
      <path
        d={closedPath(damp)}
        fill={TONES.lawn.base}
        stroke={TONES.lawn.light}
        strokeOpacity={0.5}
        strokeWidth={34}
        strokeLinejoin="round"
        paintOrder="stroke"
      />
      <path d={patches(16, [26, 74], 0.26, 60, lawn, near)} fill={TONES.lawn.shade} opacity={0.6} />
      <path d={patches(20, [20, 60], 0.24, 46, lawn, near)} fill={TONES.lawn.light} opacity={0.9} />
      <path d={patches(13, [18, 50], 0.14, 60, meadow, near)} fill={TONES.meadow.shade} />
      <path d={patches(11, [18, 50], 0.14, 60, meadow, near)} fill={TONES.meadow.pale} opacity={0.8} />
      <path d={tufts(80 * share, 20, meadow, near)} fill={TONES.meadow.deep} />
      <path d={tufts(100 * share, 17, lawn, near)} fill={TONES.lawn.deep} opacity={0.8} />
      <path d={tufts(85 * share, 15, dry, near)} fill={TONES.lawn.pale} />
      <path d={flowers} fill={TONES.petal.white} opacity={0.85} />
    </g>
  )
}
