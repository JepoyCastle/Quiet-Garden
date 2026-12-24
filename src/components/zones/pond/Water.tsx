import { between, blob, closedPath, scatter, seededRandom, shifted } from '../../ground/shapes.ts'
import type { Point } from '../../ground/shapes.ts'
import { fits } from './stretch.ts'
import type { Stretch } from './stretch.ts'
import { POND_TONES } from './tones.ts'

const { water: TONE } = POND_TONES

/** Where the sky lies on the water. `reach` is half its width. */
export interface Light {
  at: Point
  reach: number
}

export interface WaterProps {
  stretch: Stretch
  lights: readonly Light[]
  /** Deeper water, a shade darker. */
  depths?: readonly Light[]
  /** What stands on the far bank darkens the water in front of it: [x, y, half its width]. */
  mirrored?: readonly (readonly [x: number, y: number, across: number])[]
}

/** Still water in a few flat tones: shaded below the far bank, bright where the sky falls in. */
export function Water({ stretch, lights, depths = [], mirrored = [] }: WaterProps) {
  const { water, width, seed, joins } = stretch
  const random = seededRandom(seed + 19)
  const outline = closedPath(water)
  const clip = `lotus-pond-water-${seed}-${stretch.runsOn ? 'on' : 'end'}`

  const streaks = (count: number, [low, high]: Point, thickness: number) =>
    scatter(
      random,
      { left: 30, top: joins ? 0 : 240, right: width - 30, bottom: stretch.height - 40 },
      (count * stretch.height) / 1000,
      70,
      () => true,
    )
      .filter(([, y]) => fits(stretch, y, 8, 8))
      .map((centre) => closedPath(blob(random, centre, between(random, low, high), thickness, 7, 0.26)))
      .join('')
  // Level strokes laid close together, so the light has the ragged ends it has on real water.
  const pools = (places: readonly Light[], scale: number, dx: number, dy: number, rows: number) =>
    places
      .flatMap(({ at: [x, y], reach }) =>
        Array.from({ length: rows }, (_, row) => {
          const up = ((row / (rows - 1)) * 2 - 1) * 0.86
          const across = reach * scale * Math.sqrt(1.06 - up * up) * between(random, 0.78, 1.12)
          const thick = (reach * scale * 0.34) / rows
          const centre: Point = [
            x + reach * dx + between(random, -0.2, 0.2) * across,
            y + reach * dy + up * reach * scale * 0.24,
          ]
          return closedPath(blob(random, centre, across, thick, 11, 0.13))
        }),
      )
      .join('')
  // Short level strokes that get narrower farther out, the way still water breaks up a reflection.
  const mirrors = mirrored
    .flatMap(([x, y, across]) =>
      Array.from({ length: 5 }, (_, row) => {
        const centre: Point = [x + between(random, -6, 6), y + 6 + row * 11]
        return closedPath(blob(random, centre, across * (1.05 - row * 0.17), 7.4 - row * 0.7, 9, 0.2))
      }),
    )
    .join('')

  return (
    <g>
      <clipPath id={clip}>
        <path d={outline} />
      </clipPath>
      <path d={outline} fill="none" stroke={POND_TONES.water.under} strokeWidth={26} opacity={0.75} />
      <g clipPath={`url(#${clip})`}>
        <path d={outline} fill={TONE.deep} />
        <path d={closedPath(shifted(water, 7, 24))} fill={TONE.shade} />
        <path d={closedPath(shifted(water, 16, 56))} fill={TONE.base} />
        <path d={pools(depths, 1, 0, 0, 7)} fill={TONE.dim} opacity={0.85} />
        <path d={mirrors} fill={TONE.green} opacity={0.7} />
        <path d={pools(lights, 1, 0, 0, 7)} fill={TONE.lit} opacity={0.9} />
        <path d={pools(lights, 0.66, 0.16, 0.03, 5)} fill={TONE.light} opacity={0.85} />
        <path d={pools(lights, 0.3, 0.3, 0.05, 3)} fill={TONE.glint} opacity={0.8} />
        <path d={streaks(30, [16, 52], 3.4)} fill={TONE.shade} opacity={0.45} />
        <path d={streaks(34, [14, 46], 3)} fill={TONE.light} opacity={0.75} />
        <path d={streaks(12, [10, 30], 2.4)} fill={TONE.pale} opacity={0.7} />
      </g>
    </g>
  )
}
