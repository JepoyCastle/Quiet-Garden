import { clipOf, drawTiny, endsBefore, stretchOf } from './compositions.ts'
import type { Composition } from './compositions.ts'
import { TONES } from './palette.ts'
import { between, blob, closedPath, isInside, scatter, seededRandom, tuft } from './shapes.ts'
import type { Area, Point } from './shapes.ts'

/** The rough grass that runs on past the garden, as far as any window can see. */
export function Meadow({ composition }: { composition: Composition }) {
  const { width, height, seed, lawn, onward } = composition
  const random = seededRandom(seed)
  const { top, bottom, share } = stretchOf(composition, -700, 700)
  const area: Area = { left: -1100, top, right: width + 1100, bottom }
  const outside = (point: Point) => !isInside(point, lawn)
  const some = (count: number, gap: number) =>
    scatter(random, area, Math.round(count * share), gap, outside)

  // Strips have only the patches that run on from their neighbours.
  const swathes = (count: number, gap: number) =>
    share < 1 ? '' : scatter(random, area, count, gap, () => true)
      .map((centre) => {
        const [across, down] = [between(random, 150, 380), between(random, 36, 92)]
        const swathe = closedPath(blob(random, centre, across, down, 11, 0.24))
        return endsBefore(composition, centre[1], down * 1.24) ? swathe : ''
      })
      .join('')
  const dabs = (count: number) =>
    some(count, 60)
      .map((centre) => {
        const dab = closedPath(blob(random, centre, between(random, 18, 52), between(random, 3, 7), 7, 0.3))
        return endsBefore(composition, centre[1], 9) ? dab : ''
      })
      .join('')
  const grass = (count: number, tall: number) =>
    some(count, 46)
      .map((point) => tuft(random, point, tall * between(random, 0.7, 1.25)))
      .join('')
  const flowers = some(90, 90).flatMap(([x, y]) =>
    Array.from({ length: 2 + Math.floor(random() * 4) }, () =>
      drawTiny(
        composition,
        random,
        [x + between(random, -26, 26), y + between(random, -11, 11)],
        3.1,
        2.5,
        5,
        0.2,
      ),
    ),
  )

  return (
    <g>
      <g clipPath={clipOf(composition, 'meadow')}>
        <rect x={-3300} y={-2100} width={width * 9} height={height * 7 + 2100} fill={TONES.meadow.base} />
        <path d={swathes(46, 190) + (onward?.meadow.shade ?? '')} fill={TONES.meadow.shade} opacity={0.6} />
        <path d={swathes(46, 190) + (onward?.meadow.light ?? '')} fill={TONES.meadow.light} opacity={0.8} />
        <path d={swathes(20, 300)} fill={TONES.meadow.pale} opacity={0.55} />
      </g>
      <path d={dabs(150)} fill={TONES.meadow.shade} />
      <path d={dabs(130)} fill={TONES.meadow.pale} opacity={0.8} />
      <path d={grass(260, 20)} fill={TONES.meadow.deep} />
      <path d={grass(200, 16)} fill={TONES.meadow.pale} />
      <path d={flowers.join('')} fill={TONES.petal.white} opacity={0.85} />
    </g>
  )
}
