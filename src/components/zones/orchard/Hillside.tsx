import { TONES } from '../../ground/palette.ts'
import {
  between,
  blob,
  closedPath,
  scatter,
  seededRandom,
  shifted,
  speck,
  tuft,
  walk,
} from '../../ground/shapes.ts'
import type { Point, Random } from '../../ground/shapes.ts'
import type { Step } from './land.ts'
import { HILL } from './palette.ts'

/** Windows never show more than this in front of the last bank. */
const VISIBLE = 340

const near = ([x, y]: Point, [ox, oy]: Point, reachX: number, reachY: number) =>
  Math.hypot((x - ox) / reachX, (y - oy) / reachY) < 1

/** The lip and the foot of a bank, which rolls along the slope, steep here and nearly gone there. */
function bankOf(random: Random, width: number, top: number): { lip: Point[]; foot: Point[] } {
  const turn = random() * 6
  const across = Array.from({ length: Math.ceil((width + 1920) / 110) + 1 }, (_, index) => -960 + index * 110)
  const lip = across.map((x): Point => [x, top + 17 + Math.sin(x / 190 + turn) * 13 + between(random, -4, 4)])
  const steep = (x: number) => 4 + 13 * (1 + Math.sin(x / 260 + turn * 1.7)) + between(random, 0, 5)
  return { lip, foot: lip.map(([x, y]) => [x, y + steep(x)]) }
}

const downFrom = (line: readonly Point[], bottom: number): Point[] => {
  const [left, right] = [line[0]?.[0] ?? 0, line[line.length - 1]?.[0] ?? 0]
  return [...line, [right + 40, bottom], [left - 40, bottom]]
}

function drawStep(width: number, { top, bottom, feet, stones, track, seed }: Step, crest?: Point[]) {
  const random = seededRandom(seed * 13)
  const { lip, foot } = crest ? { lip: crest, foot: crest } : bankOf(random, width, top)
  const lipAt = (x: number) => foot.find(([left]) => left > x)?.[1] ?? top
  const fades = feet.length === 0
  const depth = fades ? VISIBLE : bottom - top
  const area = { left: -420, top, right: width + 420, bottom: top + depth }
  const share = (depth * (width + 840)) / 1e6

  const onGrass = (point: Point) => point[1] > lipAt(point[0]) + 14
  const open = (point: Point) =>
    onGrass(point) &&
    !feet.some((spot) => near(point, spot, 128, 54)) &&
    !stones.some((stone) => near(point, stone, 44, 26))

  const swathes = (count: number) =>
    Array.from({ length: Math.ceil(count * share) }, () => {
      const centre: Point = [between(random, -700, width + 700), between(random, top + 60, top + depth)]
      const reach: Point = [between(random, 130, 300), between(random, 16, 40)]
      const swathe = closedPath(blob(random, centre, ...reach, 11, 0.22))
      return centre[1] - reach[1] * 1.3 > lipAt(centre[0]) + 6 ? swathe : ''
    }).join('')
  const dabs = (count: number) =>
    scatter(random, area, count * share, 40, open)
      .map((at) => speck(random, at, between(random, 14, 34), between(random, 2.4, 4.6)))
      .join('')

  // Long grass grows in drifts; around the trees it is kept short.
  const drifts = scatter(random, area, 30 * share, 120, open)
  const long = drifts.flatMap(([x, y]) =>
    Array.from({ length: 3 + Math.floor(random() * 4) }, (): Point => [
      x + between(random, -52, 52),
      y + between(random, -13, 13),
    ]),
  ).filter(open)
  const grass = (feetOfGrass: Point[], tall: number) =>
    feetOfGrass.map((at) => tuft(random, at, tall * between(random, 0.75, 1.25))).join('')
  const seedHeads = long
    .filter(() => random() < 0.6)
    .map(([x, y]) => {
      const at: Point = [x + between(random, -9, 9), y - between(random, 25, 36)]
      return speck(random, at, 1.9, 4.6)
    })
    .join('')

  const clover = scatter(random, area, 14 * share, 150, open)
  const petals = (from: Point[], count: number, spread: number) =>
    from
      .flatMap(([x, y]) =>
        Array.from({ length: Math.ceil(random() * count) }, () =>
          speck(random, [x + between(random, -spread, spread), y + between(random, -10, 9)], 3.1, 2.5),
        ),
      )
      .join('')

  const inView = ([x]: Point) => x > area.left && x < area.right
  const edge = crest ? [] : walk(lip, 15).filter((point) => inView(point) && random() < 0.6)
  const ledge = crest ? [] : walk(foot, 18).filter((point) => inView(point) && random() < 0.45)
  const rings = feet.map((at) => ({
    mown: blob(random, at, 122, 47, 14, 0.07),
    earth: blob(random, at, 64, 21, 12, 0.09),
  }))
  // In front of the last bank the path fades into the grass.
  const worn = (side: 1 | -1) =>
    track.map(([x, y], n): Point => [
      x + side * (fades && n === track.length - 1 ? 14 : between(random, 38, 50)),
      y,
    ])
  const flat = stones.map((at) => blob(random, at, between(random, 25, 37), between(random, 12, 17), 9, 0.1))

  return {
    bank: crest ? '' : closedPath(downFrom(lip, bottom + 80)),
    bankLight: crest
      ? ''
      : closedPath([...shifted(lip, 0, -1), ...shifted(lip, 0, 7).reverse()]),
    level: closedPath(downFrom(foot, bottom + 80)),
    shade: swathes(16),
    light: swathes(18),
    sun: swathes(8),
    dabs: dabs(38),
    darkDabs: dabs(24),
    lipGrass: grass(edge.map(([x, y]) => [x + between(random, -4, 4), y + between(random, 5, 11)]), 17),
    lipBlades: grass(edge.filter((_, n) => n % 3 === 0), 21),
    ledgeGrass: grass(ledge.map(([x, y]) => [x, y + between(random, 1, 6)]), 15),
    mown: rings.map(({ mown }) => closedPath(mown)).join(''),
    mownRim: rings.map(({ mown }) => closedPath(shifted(mown, 0, -4))).join(''),
    earth: rings.map(({ earth }) => closedPath(earth)).join(''),
    earthLight: feet.map(([x, y]) => closedPath(blob(random, [x - 5, y + 3], 52, 14, 11, 0.12))).join(''),
    earthCrumbs: feet
      .flatMap(([x, y]) =>
        Array.from({ length: 9 }, () => {
          const [turn, out] = [random() * Math.PI * 2, between(random, 0.45, 1.06)]
          const at: Point = [x + Math.cos(turn) * out * 64, y + Math.sin(turn) * out * 22]
          return speck(random, at, between(random, 2.4, 5), between(random, 1.6, 2.8))
        }),
      )
      .join(''),
    ringGrass: grass(
      rings.flatMap(({ earth }) => walk(earth, 15, true).filter(() => random() < 0.6)).map(([x, y]) => [x, y + 4]),
      12,
    ),
    shortGrass: grass(scatter(random, area, 60 * share, 40, open), 13),
    longDark: grass(long.filter((_, n) => n % 2 === 0), 33),
    longLight: grass(long.filter((_, n) => n % 2 === 1), 29),
    seedHeads,
    cloverLeaves: clover
      .flatMap(([x, y]) =>
        Array.from({ length: 12 }, () =>
          speck(random, [x + between(random, -34, 34), y + between(random, -11, 11)], 5, 3.2),
        ),
      )
      .join(''),
    cream: petals(clover, 5, 28) + petals(drifts, 3, 60),
    butter: petals(scatter(random, area, 12 * share, 130, open), 6, 34),
    worn: track.length > 1 ? closedPath([...worn(-1), ...worn(1).reverse()]) : '',
    stoneShadow: flat.map((stone) => closedPath(shifted(stone, 5, 8))).join(''),
    stoneSide: flat.map((stone) => closedPath(shifted(stone, 0, 5))).join(''),
    stoneTop: flat.map((stone) => closedPath(stone)).join(''),
    stoneLight: stones.map(([x, y]) => closedPath(blob(random, [x - 5, y - 3], 18, 7, 7, 0.18))).join(''),
    stoneGrass: grass(stones.map(([x, y]) => [x + between(random, -26, 26), y + 18]), 12),
  }
}

interface HillsideProps {
  width: number
  step: Step
  /** Only the first step has open sky behind it instead of a bank. */
  crest?: Point[]
}

export function Hillside({ width, step, crest }: HillsideProps) {
  const drawing = drawStep(width, step, crest)
  const { grass, petal } = HILL
  return (
    <g>
      {!crest && <path d={drawing.bank} fill={grass.deep} />}
      {!crest && <path d={drawing.bankLight} fill={grass.dark} opacity={0.55} />}
      <path d={drawing.level} fill={grass.base} />
      <path d={drawing.shade} fill={grass.shade} opacity={0.55} />
      <path d={drawing.light} fill={grass.light} opacity={0.75} />
      <path d={drawing.sun} fill={grass.straw} opacity={0.32} />
      <path d={drawing.dabs} fill={grass.pale} opacity={0.75} />
      <path d={drawing.darkDabs} fill={grass.shade} opacity={0.8} />
      {!crest && <path d={drawing.lipGrass} fill={grass.base} />}
      {!crest && <path d={drawing.lipBlades} fill={grass.pale} />}
      {!crest && <path d={drawing.ledgeGrass} fill={grass.light} />}
      <path d={drawing.shortGrass} fill={grass.deep} opacity={0.7} />
      <path d={drawing.cloverLeaves} fill={HILL.crown.light} />

      {step.feet.length > 0 && (
        <>
          <path d={drawing.mown} fill={grass.deep} opacity={0.45} />
          <path d={drawing.mownRim} fill={grass.light} />
          <path d={drawing.earth} fill={TONES.soil.shade} />
          <path d={drawing.earthLight} fill={TONES.soil.base} />
          <path d={drawing.earthCrumbs} fill={TONES.soil.light} />
          <path d={drawing.ringGrass} fill={grass.shade} />
        </>
      )}
      {step.stones.length > 0 && (
        <>
          <path d={drawing.worn} fill={grass.straw} opacity={0.4} />
          <path d={drawing.stoneShadow} fill={TONES.shadow} opacity={0.18} />
          <path d={drawing.stoneSide} fill={TONES.stone.deep} />
          <path d={drawing.stoneTop} fill={TONES.stone.light} />
          <path d={drawing.stoneLight} fill={TONES.stone.pale} opacity={0.75} />
          <path d={drawing.stoneGrass} fill={grass.deep} />
        </>
      )}

      <path d={drawing.longDark} fill={grass.deep} />
      <path d={drawing.longLight} fill={grass.pale} />
      <path d={drawing.seedHeads} fill={grass.straw} />
      <path d={drawing.cream} fill={petal.cream} />
      <path d={drawing.butter} fill={petal.butter} />
    </g>
  )
}
