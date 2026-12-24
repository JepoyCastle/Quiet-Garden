import { between, blob, closedPath, seededRandom } from '../../ground/shapes.ts'
import type { Point } from '../../ground/shapes.ts'
import { HILL } from './palette.ts'

interface HillsProps {
  width: number
  /** Skyline of the orchard's own hill; everything here lies behind it. */
  crest: readonly Point[]
}

/** Points along one far ridge, lying `above` the crest where the two are closest. */
function ridge(width: number, above: number, swell: number, turn: number): Point[] {
  return Array.from({ length: 19 }, (_, index): Point => {
    const x = -1100 + (index / 18) * (width + 2200)
    const roll = Math.sin(x / 330 + turn) * 0.7 + Math.sin(x / 151 + turn * 2.3) * 0.3
    return [x, 214 - above - swell * (roll + 1) * 0.5]
  })
}

const heightAt = (line: readonly Point[], x: number) => line.find(([left]) => left >= x)?.[1] ?? 0

/** Open sky, three ridges and a neighbour's orchard, all pale enough to stay behind the title. */
export function Hills({ width, crest }: HillsProps) {
  const random = seededRandom(width + 71)
  const [far, middle, near] = [ridge(width, 84, 62, 0.6), ridge(width, 44, 52, 2.9), ridge(width, 6, 44, 5.1)]
  const land = (line: Point[]) => closedPath([...line, [width + 1300, 700], [-1300, 700]])

  // Little round trees in rows on the middle ridge, and a loose hedge along the nearest.
  const rows = [16, 30, 45].flatMap((down, row) =>
    Array.from({ length: 13 }, (_, index) => {
      const x = width * 0.6 + index * 19 + row * 9
      const size = 6.5 + row * 0.8
      return closedPath(blob(random, [x, heightAt(middle, x) + down], size, size * 0.86, 7, 0.1))
    }),
  )
  const hedge = Array.from({ length: 46 }, (_, index) => {
    const x = -900 + (index / 45) * (width + 1800) + between(random, -16, 16)
    if (random() < 0.3) return ''
    const size = between(random, 9, 21)
    return closedPath(blob(random, [x, heightAt(near, x) + 5], size * 1.25, size * 0.78, 9, 0.12))
  })
  const fields = [0.12, 0.44, 0.86].map((along) => {
    const x = width * along
    return closedPath(blob(random, [x, heightAt(near, x) + 34], between(random, 90, 150), 11, 10, 0.18))
  })
  const clouds = [-0.3, 0.2, 0.72, 1.2].map((along, index) =>
    closedPath(blob(random, [width * along, 20 - (index % 2) * 74], between(random, 170, 260), 17, 11, 0.24)),
  )
  const hollow = closedPath([...crest.map(([x, y]): Point => [x, y - 7]), [width + 1300, 700], [-1300, 700]])

  return (
    <g>
      <rect x={-3300} y={-2100} width={width + 6600} height={2900} fill={HILL.sky.base} />
      <path d={clouds.join('')} fill={HILL.sky.pale} opacity={0.8} />
      <path d={land(far)} fill={HILL.ridge.far} />
      <path d={land(middle)} fill={HILL.ridge.middle} />
      <path d={rows.join('')} fill={HILL.ridge.trees} opacity={0.75} />
      <path d={land(near)} fill={HILL.ridge.near} />
      <path d={fields.join('')} fill={HILL.ridge.field} opacity={0.8} />
      <path d={hedge.join('')} fill={HILL.ridge.trees} />
      <path d={hollow} fill={HILL.grass.shade} />
    </g>
  )
}
