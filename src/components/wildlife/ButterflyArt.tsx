import { closedPath } from '../ground/shapes.ts'
import type { Point } from '../ground/shapes.ts'

interface Coat {
  light: string
  base: string
  deep: string
  spot: string
}

/** Dusty lavender, and the ochre of the daisies' hearts. */
const COATS: readonly [Coat, ...Coat[]] = [
  { light: '#cbc0dd', base: '#a99cc6', deep: '#80739f', spot: '#f3ead6' },
  { light: '#efd191', base: '#ddb25a', deep: '#b2853c', spot: '#f8eed6' },
]

const FORE: Point[] = [[2, -5], [9, -18], [22, -30], [37, -33], [42, -26], [38, -13], [27, -2], [12, 3], [3, 3]]
const HIND: Point[] = [[3, 1], [14, 2], [26, 6], [31, 15], [26, 25], [18, 27], [13, 22], [6, 14]]
const FORE_EDGE: Point[] = [[37, -33], [42, -26], [38, -13], [27, -2], [29, -10], [34, -20], [33, -28]]
const HIND_EDGE: Point[] = [[31, 15], [26, 25], [18, 27], [13, 22], [20, 21], [25, 15]]
const FORE_LIGHT: Point[] = [[6, -8], [13, -19], [24, -27], [28, -22], [20, -11], [9, -3]]
const HIND_LIGHT: Point[] = [[7, 4], [17, 6], [21, 11], [17, 16], [10, 12]]

const WINGS = closedPath(FORE) + closedPath(HIND)
const EDGES = closedPath(FORE_EDGE) + closedPath(HIND_EDGE)
const LIGHTS = closedPath(FORE_LIGHT) + closedPath(HIND_LIGHT)
const BODY = closedPath([[0, -16], [3.6, -12], [3.4, 2], [2.4, 14], [0, 21], [-2.4, 14], [-3.4, 2], [-3.6, -12]])

/** Seen from above with its head up; each pair of wings folds toward the body. */
export function ButterflyArt({ index }: { index: number }) {
  const coat = COATS[index % COATS.length] ?? COATS[0]
  const wings = (
    <>
      <path d={WINGS} className="butterfly-ink" />
      <path d={WINGS} fill={coat.base} />
      <path d={LIGHTS} fill={coat.light} />
      <path d={EDGES} fill={coat.deep} />
      <ellipse cx="33" cy="-24" rx="2.6" ry="2.2" fill={coat.spot} />
      <ellipse cx="22" cy="19" rx="2.3" ry="2" fill={coat.spot} />
    </>
  )
  return (
    <svg viewBox="-50 -42 100 80" className="butterfly-art">
      <path d="M-1 -13Q-3 -24 -11 -30M1 -13Q3 -24 11 -30" className="butterfly-feeler" />
      <g className="butterfly-wings">{wings}</g>
      <g transform="scale(-1 1)">
        <g className="butterfly-wings">{wings}</g>
      </g>
      <path d={BODY} fill="#5d5344" />
    </svg>
  )
}
