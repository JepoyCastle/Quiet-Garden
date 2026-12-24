import { TONES } from '../../ground/palette.ts'
import { between, blob, closedPath, seededRandom, shifted, straightPath, tuft } from '../../ground/shapes.ts'
import type { Point, Random } from '../../ground/shapes.ts'
import { drawShrub } from '../../ground/Shrubbery.tsx'
import { HILL } from './palette.ts'

const drawAll = (shapes: Point[][]) => shapes.map((shape) => closedPath(shape)).join('')

/** Grass at the foot of something, so that it stands in the meadow and not on it. */
function grassAt(random: Random, feet: Point[], low: number, high: number): string {
  return feet.map((foot) => tuft(random, foot, between(random, low, high))).join('')
}

/** Whole fruit, lit from the upper left. */
function Fruit({ at, size, random }: { at: Point[]; size: number; random: Random }) {
  const layer = (lift: number, scale: number) =>
    drawAll(at.map(([x, y]) => blob(random, [x - lift, y - lift], size * scale, size * scale, 9, 0.05)))
  return (
    <>
      <path d={layer(0, 1)} fill={HILL.fruit.shade} />
      <path d={layer(size * 0.16, 0.8)} fill={HILL.fruit.base} />
      <path d={layer(size * 0.36, 0.28)} fill={HILL.fruit.light} />
    </>
  )
}

/** The oldest tree of the orchard, with a picker's ladder leaning in its crown. */
export function OldTree({ at: [x, y], size }: { at: Point; size: number }) {
  const random = seededRandom(5113)
  const crown = drawShrub({ at: [0, -size * 0.6], size, seed: 313 })
  const { crown: leaf, grass } = HILL
  const hanging = Array.from({ length: 13 }, (): Point => {
    const [turn, out] = [random() * Math.PI * 2, Math.sqrt(random())]
    return [Math.cos(turn) * out * size * 0.78, -size * 1.16 + Math.sin(turn) * out * size * 0.52]
  })
  const s = size / 130
  const shade = blob(random, [size * 0.26, 6], size * 1.02, size * 0.24, 14, 0.06)
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={closedPath(shade)} fill={grass.dark} opacity={0.4} />
      <g transform={`scale(${s.toFixed(3)})`}>
        <path
          d="M-25 7C-16 -8 -15 -40 -20 -66C-26 -88 -44 -102 -58 -112L-48 -120C-34 -112 -20 -102 -11 -88C-9 -106 -12 -122 -16 -136L-2 -138C2 -122 4 -108 6 -92C16 -104 30 -114 44 -120L52 -111C36 -102 24 -88 20 -68C15 -42 18 -10 30 6C14 0 8 12 1 11C-6 11 -12 2 -25 7Z"
          fill={TONES.wood.deep}
        />
        <path
          d="M-25 7C-16 -8 -15 -40 -20 -66C-26 -88 -44 -102 -58 -112L-52 -117C-34 -106 -18 -94 -10 -76C-3 -50 -8 -18 -9 5C-14 3 -18 5 -25 7Z"
          fill={TONES.wood.shade}
        />
        <path d="M-6 -60Q1 -44 -1 -20M7 -52Q5 -34 9 -14" stroke={TONES.soil.deep} strokeWidth={2} fill="none" opacity={0.5} />
      </g>
      <path d={crown.deep} fill={leaf.deep} />
      <path d={crown.base} fill={leaf.shade} />
      <path d={crown.deepFlecks} fill={leaf.deep} opacity={0.8} />
      <path d={crown.light} fill={leaf.base} />
      <path d={crown.pale} fill={leaf.light} />
      <path d={crown.paleFlecks} fill={leaf.pale} />
      <Fruit at={hanging} size={7.6 * s} random={random} />
      <Ladder scale={s} />
      <path
        d={grassAt(random, [[-30 * s, 11], [-12 * s, 11], [14 * s, 11], [34 * s, 11]], 18, 28)}
        fill={grass.deep}
      />
    </g>
  )
}

/** Its foot stands out in the grass on the left; its top is lost among the leaves. */
function Ladder({ scale }: { scale: number }) {
  const [foot, top]: [Point, Point] = [[-112, 20], [-52, -196]]
  const spread = [30, 20] as const
  const along = (t: number, side: number): Point => [
    foot[0] + (top[0] - foot[0]) * t + side * (spread[0] + (spread[1] - spread[0]) * t),
    foot[1] + (top[1] - foot[1]) * t + side * (6 - t * 4),
  ]
  const rail = (side: number, from: number, to: number) => {
    const [[x0, y0], [x1, y1]] = [along(0, side), along(1, side)]
    return straightPath([[x0 + from, y0], [x1 + from, y1], [x1 + to, y1], [x0 + to, y0]])
  }
  const rungs = [0.1, 0.23, 0.36, 0.49, 0.62, 0.75, 0.88]
  const rung = (from: number, to: number) =>
    rungs
      .map((t) => {
        const [[x0, y0], [x1, y1]] = [along(t, 0), along(t, 1)]
        return straightPath([[x0, y0 + from], [x1, y1 + from], [x1, y1 + to], [x0, y0 + to]])
      })
      .join('')
  return (
    <g transform={`scale(${scale.toFixed(3)})`}>
      <path d="M-114 22L-76 28L-34 40L-74 36Z" fill={HILL.grass.dark} opacity={0.4} />
      <path d={rung(-3, 4)} fill={TONES.wood.shade} />
      <path d={rung(-3, 0.5)} fill={TONES.wood.light} />
      <path d={rail(0, -4, 4) + rail(1, -4, 4)} fill={TONES.wood.shade} />
      <path d={rail(0, -4, 0.5) + rail(1, -4, 0.5)} fill={TONES.wood.pale} />
    </g>
  )
}

const HEAP: Point[] = [
  [-26, -44], [-9, -48], [10, -48], [27, -43], [-17, -57], [1, -61], [18, -56], [-35, -38], [36, -38],
]
const FALLEN: Point[] = [[-66, 4], [58, 12], [76, 2]]
const LEAVES: Point[] = [[-14, -68], [22, -66], [-34, -48]]

/** Whatever was picked this morning, waiting by the path for someone to carry it in. */
export function FruitBasket({ at: [x, y] }: { at: Point }) {
  const random = seededRandom(929)
  const { fruit, grass } = HILL
  const shade = blob(random, [16, 6], 76, 15, 13, 0.07)
  const weave = [0, 1, 2].flatMap((row) =>
    Array.from({ length: 7 }, (_, n) => {
      const [cx, cy] = [-33 + n * 11 + (row % 2) * 5.5, -23 + row * 9.5]
      return closedPath(blob(random, [cx * (1 - row * 0.05), cy + 5 - (cx / 40) ** 2 * 5], 4.6, 2.7, 6, 0.08))
    }),
  )
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={closedPath(shade)} fill={grass.dark} opacity={0.4} />
      <path d="M-46 -36C-42 -100 42 -102 46 -36L39 -36C34 -88 -34 -86 -39 -36Z" fill={TONES.wood.deep} />
      <Fruit at={[...FALLEN, ...HEAP]} size={10.4} random={random} />
      <path d={drawAll(LEAVES.map((leaf) => blob(random, leaf, 8, 3.4, 7, 0.12)))} fill={fruit.leaf} />
      <path d="M-50 -38C-46 -8 -40 4 -32 8C-14 15 14 15 32 8C40 4 46 -8 50 -38C30 -28 -30 -28 -50 -38Z" fill={TONES.wood.shade} />
      <path d="M-50 -38C-46 -8 -40 4 -32 8C-24 11 -14 13 -6 13C-20 0 -24 -16 -26 -32C-36 -34 -44 -36 -50 -38Z" fill={TONES.wood.base} />
      <path d={weave.join('')} fill={TONES.wood.light} opacity={0.75} />
      <path d="M-53 -41C-36 -28 36 -28 53 -41L52 -33C34 -20 -34 -20 -52 -33Z" fill={TONES.wood.pale} />
      <path d={grassAt(random, [[-44, 15], [-18, 15], [30, 15], [48, 15]], 13, 20)} fill={grass.deep} />
    </g>
  )
}

/** Field stones that came up with the plough. */
export function Boulders({ at }: { at: Point[] }) {
  const random = seededRandom(677)
  const stones = at.map(([x, y], index) => {
    const size = index % 2 ? 27 : 42
    const patch = (dx: number, dy: number, across: number, down: number) =>
      blob(random, [x + dx * size, y + dy * size], across * size, down * size, 9, 0.1)
    return {
      shade: patch(0.24, 0.1, 1.2, 0.36),
      top: patch(0, -0.34, 1, 0.62),
      light: patch(-0.16, -0.5, 0.7, 0.34),
      moss: patch(0.32, -0.22, 0.36, 0.17),
      feet: [-0.8, -0.2, 0.5, 0.95].map((along): Point => [x + along * size, y + 8]),
    }
  })
  return (
    <g>
      <path d={drawAll(stones.map(({ shade }) => shade))} fill={HILL.grass.dark} opacity={0.4} />
      <path d={drawAll(stones.map(({ top }) => shifted(top, 1, 7)))} fill={TONES.stone.deep} />
      <path d={drawAll(stones.map(({ top }) => top))} fill={TONES.stone.shade} />
      <path d={drawAll(stones.map(({ light }) => light))} fill={TONES.stone.light} />
      <path d={drawAll(stones.map(({ moss }) => moss))} fill={HILL.crown.light} opacity={0.9} />
      <path d={grassAt(random, stones.flatMap(({ feet }) => feet), 16, 30)} fill={HILL.grass.deep} />
    </g>
  )
}
