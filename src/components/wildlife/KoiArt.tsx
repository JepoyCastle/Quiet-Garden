import { closedPath } from '../ground/shapes.ts'
import type { Point } from '../ground/shapes.ts'

/** Drawn from above, swimming to the right, about 104 units from nose to tail. */
export const KOI_LENGTH = 104

interface Coat {
  body: string
  side: string
  fin: string
  mark: string
}

/** Already seen through a little water: muted, and close to each other in depth of tone. */
const COATS: readonly [Coat, ...Coat[]] = [
  { body: '#f0e3c8', side: '#dccaa9', fin: '#e9dcc2', mark: '#c67a58' },
  { body: '#c97f5e', side: '#ac664b', fin: '#dba486', mark: '#ecd9b8' },
  { body: '#64727f', side: '#505e6c', fin: '#8b99a1', mark: '#a4afb0' },
]

const mirrored = (side: readonly Point[]): Point[] => [
  ...side,
  ...side.map(([x, y]): Point => [x, -y]).reverse(),
]

const FRONT = closedPath(
  mirrored([[-14, 11.2], [0, 13.2], [14, 13], [28, 10.8], [38, 7.4], [43.5, 2.6]]),
)
const FRONT_SIDE = closedPath([
  [-14, 11.2], [0, 13.2], [14, 13], [28, 10.8], [38, 7.4], [43.5, 2.6], [36, 4.2], [18, 7.6],
  [0, 7.8], [-14, 6.2],
])
const REAR = closedPath(mirrored([[-38, 3.6], [-26, 7.2], [-12, 11], [-2, 11.6], [6, 8]]))
const REAR_SIDE = closedPath([
  [-38, 3.6], [-26, 7.2], [-12, 11], [-2, 11.6], [-2, 7.6], [-14, 6], [-28, 2.8],
])
const TAIL = closedPath([
  [-33, 0], [-38, 4], [-46, 9.5], [-56, 14.5], [-61, 13], [-56, 6.5], [-52, 1], [-55, -5.5],
  [-59, -12], [-54, -13.5], [-45, -8.8], [-38, -3.6],
])
const PECTORAL = closedPath([[20, 9], [18, 17], [9, 25.5], [2, 27], [2, 21], [8, 12]])
const PELVIC = closedPath([[-13, 8], [-17, 14.5], [-24, 17.5], [-26, 14.5], [-22, 7.5]])

const MARKS_FRONT = [
  [
    [[22, -8], [30, -7.6], [35, -2], [31, 4], [22, 5], [15, 0.6]],
    [[-9, -11], [2, -12], [7, -5], [2, 2], [-8, 4.4], [-13, -2]],
  ],
  [[[2, -8], [16, -6], [26, -1], [16, 3], [2, 2.6], [-9, -1]]],
  [
    [[12, -9], [24, -8], [31, -2.6], [22, 0.8], [10, -1]],
    [[-13, -2], [-3, 1], [-2, 7], [-10, 8]],
  ],
] as const satisfies readonly (readonly (readonly Point[])[])[]

const MARKS_REAR = [
  [[[-30, -5.6], [-21, -8], [-17, -2], [-22, 3.4], [-30, 2]]],
  [[[-27, -3.4], [-17, -5], [-12, 0], [-18, 3.6], [-27, 2]]],
  [[[-28, -5.4], [-18, -8.6], [-15, -3], [-22, 0]]],
] as const satisfies readonly (readonly (readonly Point[])[])[]

const outline = (shapes: readonly (readonly Point[])[] | undefined) =>
  (shapes ?? []).map((points) => closedPath(points)).join('')

/** Three jointed pieces: the rear swings from the body, and the tail a moment later from it. */
export function KoiArt({ index }: { index: number }) {
  const which = index % COATS.length
  const coat = COATS[which] ?? COATS[0]
  return (
    <svg viewBox="-70 -40 140 80" className="koi-art">
      <g className="koi-rear">
        <g className="koi-tail">
          <path d={TAIL} fill={coat.fin} />
          <path d="M-36 0.6L-53 8.4L-51 10.2ZM-36 -0.6L-51 -8L-49 -9.6Z" fill={coat.side} opacity="0.6" />
        </g>
        <path d={PELVIC} fill={coat.fin} />
        <path d={PELVIC} fill={coat.fin} transform="scale(1 -1)" />
        <path d={REAR} fill={coat.body} />
        <path d={REAR_SIDE} fill={coat.side} />
        <path d={outline(MARKS_REAR[which])} fill={coat.mark} />
      </g>
      <g className="koi-fin">
        <path d={PECTORAL} fill={coat.fin} />
      </g>
      <g transform="scale(1 -1)">
        <g className="koi-fin">
          <path d={PECTORAL} fill={coat.fin} />
        </g>
      </g>
      <path d={FRONT} fill={coat.body} />
      <path d={FRONT_SIDE} fill={coat.side} />
      <path d={outline(MARKS_FRONT[which])} fill={coat.mark} />
      <path d="M8 -0.8L-14 -1.4L-24 0L-14 1.2L8 0.8Z" fill={coat.side} opacity="0.7" />
      <ellipse cx="33.5" cy="7" rx="1.7" ry="1.3" fill="#4b4536" opacity="0.75" />
      <ellipse cx="33.5" cy="-7" rx="1.7" ry="1.3" fill="#4b4536" opacity="0.75" />
    </svg>
  )
}
