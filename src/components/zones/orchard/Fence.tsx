import { TONES } from '../../ground/palette.ts'
import { between, seededRandom, shifted, straightPath, tuft, walk } from '../../ground/shapes.ts'
import type { Point } from '../../ground/shapes.ts'
import { HILL } from './palette.ts'

const TALL = 50

interface FenceProps {
  line: readonly Point[]
  seed: number
  /** Where to leave an opening for the path. */
  gap?: number
}

/** A post-and-rail fence along the given line. */
export function Fence({ line, seed, gap }: FenceProps) {
  const random = seededRandom(seed)
  const posts = walk(line, 92).map(([x, y]) => ({
    x,
    y,
    lean: between(random, -2.5, 2.5),
    tall: TALL + between(random, -4, 5),
  }))
  const open = (left: number, right: number) => gap !== undefined && left < gap && right > gap

  const rails = { top: '', side: '' }
  posts.slice(1).forEach((to, index) => {
    const from = posts[index]
    if (!from || open(from.x, to.x)) return
    for (const up of [0.34, 0.74]) {
      const y0 = from.y - from.tall * up + between(random, -2, 2)
      const y1 = to.y - to.tall * up + between(random, -2, 2)
      const upper: Point[] = [[from.x, y0], [(from.x + to.x) / 2, (y0 + y1) / 2 + 1.6], [to.x, y1]]
      const rail = (thick: number) => straightPath([...upper, ...shifted(upper, 0, thick).reverse()])
      rails.side += rail(8)
      rails.top += rail(3)
    }
  })
  const each = (shape: (post: (typeof posts)[number]) => Point[]) =>
    posts.map((post) => straightPath(shape(post))).join('')
  const upright = (left: number, right: number) =>
    each(({ x, y, lean, tall }) => [
      [x + left, y + 2], [x + left + lean, y - tall], [x + right + lean, y - tall], [x + right, y + 2],
    ])
  const caps = each(({ x, y, lean, tall }) => {
    const [middle, top] = [x + lean, y - tall]
    return [[middle - 7, top], [middle, top - 5], [middle + 7, top], [middle, top + 3]]
  })
  const grass = posts.map(({ x, y }) =>
    tuft(random, [x + between(random, -9, 9), y + 4], between(random, 14, 24)),
  )

  return (
    <g>
      <path
        d={each(({ x, y }) => [[x - 5, y], [x + 6, y - 1], [x + 34, y + 11], [x + 22, y + 12]])}
        fill={HILL.grass.dark}
        opacity={0.35}
      />
      <path d={rails.side} fill={TONES.wood.shade} />
      <path d={rails.top} fill={TONES.wood.light} />
      <path d={upright(-6, 6)} fill={TONES.wood.shade} />
      <path d={upright(-6, 0.5)} fill={TONES.wood.base} />
      <path d={caps} fill={TONES.wood.pale} />
      <path d={grass.join('')} fill={HILL.grass.deep} />
    </g>
  )
}
