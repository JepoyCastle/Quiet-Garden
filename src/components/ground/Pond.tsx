import { TONES } from './palette.ts'
import { between, blob, closedPath, handCut, seededRandom, shifted, tuft, walk } from './shapes.ts'
import type { Point } from './shapes.ts'

const SHORE: Point[] = [
  [-150, -6], [-130, -46], [-72, -68], [4, -62], [70, -74], [128, -50], [152, -4], [134, 40],
  [78, 66], [8, 60], [-58, 72], [-124, 44],
]

function scaled(points: readonly Point[], by: number): Point[] {
  return points.map(([x, y]) => [x * by, y * by])
}

/** A floating leaf seen at an angle, with its notch turned to `facing` radians. */
function lilyPad([x, y]: Point, radius: number, facing: number): string {
  const rim = Array.from({ length: 13 }, (_, index): Point => {
    const angle = facing + 0.3 + (index / 12) * (Math.PI * 2 - 0.6)
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * 0.54]
  })
  const notch: Point = [x + Math.cos(facing) * radius * 0.12, y + Math.sin(facing) * radius * 0.07]
  return `M${[...rim, notch].map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`).join('L')}Z`
}

const PADS: { at: Point; radius: number; facing: number }[] = [
  { at: [-70, 22], radius: 27, facing: -0.6 },
  { at: [-28, 38], radius: 19, facing: 2.4 },
  { at: [-101, 4], radius: 15, facing: 0.9 },
  { at: [74, -30], radius: 20, facing: 2.9 },
]

const PETALS = [-1.15, -0.62, 0, 0.62, 1.15]

function petal(angle: number, length: number): string {
  const tip: Point = [Math.sin(angle) * length, -Math.cos(angle) * length * 0.9]
  const across: Point = [Math.cos(angle) * length * 0.26, Math.sin(angle) * length * 0.26]
  return (
    `M0 0Q${(tip[0] * 0.55 - across[0]).toFixed(1)} ${(tip[1] * 0.55 - across[1]).toFixed(1)} ${tip[0].toFixed(1)} ${tip[1].toFixed(1)}` +
    `Q${(tip[0] * 0.55 + across[0]).toFixed(1)} ${(tip[1] * 0.55 + across[1]).toFixed(1)} 0 0Z`
  )
}

export function Pond({ at: [x, y], scale }: { at: Point; scale: number }) {
  const random = seededRandom(404)
  const shore = handCut(SHORE, random, 2, 26)
  const rimStones = walk(scaled(SHORE, 1.07), 33, true)
    .filter((_, index) => index % 7 !== 5)
    .map((centre) => {
      const width = between(random, 13, 21)
      return blob(random, centre, width, width * between(random, 0.5, 0.62), 8, 0.12)
    })
    .sort((a, b) => (a[0]?.[1] ?? 0) - (b[0]?.[1] ?? 0))
  // Their feet stay hidden behind the stones of the far bank.
  const reedFeet: Point[] = [[-136, -40], [-122, -50], [-108, -57], [-95, -62], [-80, -66]]
  const reeds = reedFeet.map((foot, index) => ({
    blade: tuft(random, foot, 50 + (index % 3) * 14),
    tone: index % 2 ? TONES.leaf.base : TONES.leaf.shade,
  }))

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d={closedPath(handCut(scaled(SHORE, 1.2), random, 4))} fill={TONES.lawn.deep} opacity={0.5} />
      <path d={closedPath(scaled(shore, 1.05))} fill={TONES.stone.gap} />
      <clipPath id="pond-shore">
        <path d={closedPath(shore)} />
      </clipPath>
      <g clipPath="url(#pond-shore)">
        <path d={closedPath(shore)} fill={TONES.water.deep} />
        <path d={closedPath(shifted(shore, 5, 13))} fill={TONES.water.shade} />
        <path d={closedPath(shifted(shore, 10, 27))} fill={TONES.water.base} />
        <path d={closedPath(blob(random, [44, 26], 82, 21, 10, 0.14))} fill={TONES.water.light} opacity={0.8} />
        <path d={closedPath(blob(random, [62, 30], 44, 9, 8, 0.2))} fill={TONES.water.pale} opacity={0.9} />
        <path d={closedPath(blob(random, [-14, -8], 40, 4.5, 8, 0.25))} fill={TONES.water.light} opacity={0.65} />
        <path d={closedPath(blob(random, [104, -4], 22, 3, 7, 0.25))} fill={TONES.water.pale} opacity={0.6} />
        <path d={closedPath(blob(random, [-52, -30], 24, 3, 7, 0.25))} fill={TONES.water.base} opacity={0.8} />
      </g>
      {PADS.map(({ at, radius, facing }) => (
        <g key={at[0]}>
          <path d={lilyPad([at[0] + 3, at[1] + 5], radius, facing)} fill={TONES.water.deep} opacity={0.55} />
          <path d={lilyPad(at, radius, facing)} fill={TONES.leaf.base} />
          <path d={lilyPad([at[0] - radius * 0.08, at[1] - radius * 0.07], radius * 0.78, facing)} fill={TONES.leaf.light} />
        </g>
      ))}
      <g transform="translate(-66 17)">
        {PETALS.map((angle) => (
          <path key={angle} d={petal(angle, 19)} fill={TONES.petal.blush} />
        ))}
        {[-0.8, -0.28, 0.28, 0.8].map((angle) => (
          <path key={angle} d={petal(angle, 13)} fill={TONES.petal.white} />
        ))}
        <ellipse cx={0} cy={-3} rx={3.4} ry={2.4} fill={TONES.petal.cream} />
      </g>
      {reeds.map(({ blade, tone }, index) => (
        <path key={index} d={blade} fill={tone} />
      ))}
      {rimStones.map((stone, index) => (
        <g key={index}>
          <path d={closedPath(shifted(stone, 1, 5))} fill={TONES.stone.deep} />
          <path d={closedPath(stone)} fill={index % 3 ? TONES.stone.base : TONES.stone.light} />
          <path d={closedPath(shifted(scaled(stone, 0.985), -2.5, -2.5))} fill={TONES.stone.light} opacity={0.55} />
        </g>
      ))}
    </g>
  )
}
