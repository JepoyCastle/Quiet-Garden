import { TONES } from '../../ground/palette.ts'
import { between, blob, closedPath, seededRandom, shifted, walk } from '../../ground/shapes.ts'
import type { Point } from '../../ground/shapes.ts'
import { POND_TONES } from './tones.ts'

export interface StreamProps {
  /** Centre line, from the pond away over the meadow. */
  course: readonly Point[]
  /** Half its width where it enters the pond, and far away. */
  mouth: number
  seed: number
}

/** The brook that feeds the pond. It narrows quickly, which pushes the meadow back. */
export function Stream({ course, mouth, seed }: StreamProps) {
  const random = seededRandom(seed + 83)
  const line = walk(course, 26)
  const [, mouthY] = course[0] ?? [0, 0]
  const half = (y: number) => Math.max(8, mouth / (1 + ((mouthY - y) / 100) ** 1.25))
  const side = (direction: 1 | -1, extra: number) =>
    line.map(([x, y]): Point => [x + direction * (half(Math.min(y, mouthY)) + extra) * between(random, 0.94, 1.08), y])
  const bed = [...side(-1, 0), ...side(1, 0).reverse()]
  const stones = line
    .slice(4, 16)
    .flatMap(([x, y]) =>
      ([-1, 1] as const).map((direction): Point => [x + direction * (half(y) + 7) + between(random, -4, 4), y]),
    )
    .filter(() => random() < 0.72)
    .map((centre) => {
      const across = Math.max(6, half(centre[1]) * 0.42) * between(random, 0.7, 1.2)
      return blob(random, centre, across, across * 0.6, 8, 0.12)
    })
  return (
    <g>
      <path d={closedPath(bed)} fill="none" stroke={TONES.lawn.deep} strokeWidth={16} opacity={0.6} strokeLinejoin="round" />
      <path d={closedPath(bed)} fill={POND_TONES.water.shade} />
      <path d={closedPath(shifted([...side(-1, -7), ...side(1, 0).reverse()], 2, 0))} fill={POND_TONES.water.base} />
      <path d={stones.map((stone) => closedPath(shifted(stone, 0.5, 5))).join('')} fill={TONES.stone.deep} />
      <path d={stones.map(closedPath).join('')} fill={TONES.stone.light} />
    </g>
  )
}
