import { memo, useId, useMemo } from 'react'
import { blob, roughen, seededRandom, softPath } from './cutPath.ts'
import type { Point, Random } from './cutPath.ts'
import { useElementSize } from './useElementSize.ts'

const TONES = {
  lit: '#ebdfc8',
  face: '#d9c7a9',
  side: '#8c6d4e',
  bands: ['#d4c2a4', '#dccbaf'],
  streaks: ['#cbb591', '#cbb591', '#c4ad87', '#e5d8be'],
  knot: ['#c6ae88', '#b3966e', '#99794f'],
  crack: '#99794f',
  moss: ['#66805a', '#7f9a6c', '#a0b588'],
  twine: '#cbb27e',
  twineTwist: '#9a7f4e',
}

const HOLE_Y = 25
const HOLE_RADIUS = 8

/** A weathered board with a drilled hole and a loop of twine. Fills its positioned parent. */
export const WoodTag = memo(function WoodTag({ seed }: { seed: string }) {
  const { ref, width, height } = useElementSize()
  const clipId = useId()
  // The grain does not depend on the height, so it holds still while the tag grows or shrinks.
  const grain = useMemo(() => (width ? drawGrain(width, seed) : []), [width, seed])
  const board = useMemo(
    () => (width && height ? cutBoard(width, height, seed) : null),
    [width, height, seed],
  )

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0" aria-hidden="true">
      {board && (
        <svg
          width={width}
          height={height}
          className="overflow-visible"
          style={{ filter: 'drop-shadow(3px 12px 10px rgb(36 56 43 / 0.32))' }}
        >
          <clipPath id={clipId}>
            <path d={board.outline} clipRule="evenodd" />
          </clipPath>
          <path d={board.outline} fillRule="evenodd" fill={TONES.side} transform="translate(1.5 4.5)" />
          <path d={board.outline} fillRule="evenodd" fill={TONES.lit} />
          <g clipPath={`url(#${clipId})`}>
            <path d={board.outline} fill={TONES.face} transform="translate(3 3)" />
            <Marks marks={grain} />
            <Marks marks={board.cracks} />
          </g>
          <Marks marks={board.moss} />
          <Twine x={width / 2} />
        </svg>
      )}
    </div>
  )
})

function Twine({ x }: { x: number }) {
  const strands = [
    'M-1 27C-5 12-17 2-14-9C-12-19 8-21 11-11C13-3 4 10 2 27',
    'M10-11C17-20 29-19 37-10',
    'M10-10C18-9 23 0 22 11',
  ]
  return (
    <g transform={`translate(${x} 0)`} fill="none" strokeLinecap="round">
      <path d={`M${-HOLE_RADIUS} ${HOLE_Y}a8 8 0 0 1 14-5.6a9 9 0 0 0-13.4 7.6Z`} fill={TONES.side} />
      {strands.map((d) => (
        <g key={d} strokeWidth="3.2">
          <path d={d} stroke={TONES.twineTwist} strokeOpacity="0.35" transform="translate(1.5 3)" />
          <path d={d} stroke={TONES.twine} />
          <path d={d} stroke={TONES.twineTwist} strokeDasharray="0.8 4" strokeWidth="1.8" />
        </g>
      ))}
      <path d="M6-13Q10-17 14-13Q16-8 11-6Q5-7 6-13Z" fill={TONES.twine} />
      <path d="M9-7Q14-7 14-12Q17-7 11-6Z" fill={TONES.twineTwist} />
    </g>
  )
}

interface Mark {
  d: string
  fill: string
}

function Marks({ marks }: { marks: Mark[] }) {
  return marks.map((mark, index) => <path key={index} d={mark.d} fill={mark.fill} />)
}

function cutBoard(width: number, height: number, seed: string) {
  const corners: Point[] = [
    { x: 34, y: 0 },
    { x: width - 32, y: 1 },
    { x: width, y: 30 },
    { x: width - 1, y: height - 1 },
    { x: 1, y: height },
    { x: 0, y: 28 },
  ]
  const hole = `M${width / 2 - HOLE_RADIUS} ${HOLE_Y}a8 8 0 1 0 16 0a8 8 0 1 0-16 0Z`
  return {
    outline: softPath(roughen(corners, seededRandom(`${seed} edge`))) + hole,
    cracks: drawCracks(width, height, seededRandom(`${seed} cracks`)),
    moss: drawMoss(width, height, seededRandom(`${seed} moss`)),
  }
}

/** Every tag is cut from the top of a plank this long. */
const PLANK_LENGTH = 900

function drawGrain(width: number, seed: string): Mark[] {
  const random = seededRandom(`${seed} grain`)
  // Half sawn off at the edge, where it stays clear of the writing.
  const knot = { x: random() < 0.5 ? 3 : width - 3, y: 210 + random() * 150 }
  return [
    ...drawBands(width, random),
    ...drawStreaks(width, knot, random),
    ...TONES.knot.map((fill, ring) => ({
      d: softPath(blob(knot, 9 - ring * 3, 15 - ring * 4.6, random)),
      fill,
    })),
  ]
}

/** Broad, faint changes of tone, as if the board had dried unevenly. */
function drawBands(width: number, random: Random): Mark[] {
  return Array.from({ length: 5 }, (_, index) => {
    const x = ((index + random()) / 5) * width
    const half = 10 + random() * 22
    const lean = (random() - 0.5) * 26
    const corners = [
      { x: x - half, y: -10 },
      { x: x + half * 0.7, y: -10 },
      { x: x + half + lean, y: PLANK_LENGTH },
      { x: x - half * 0.8 + lean, y: PLANK_LENGTH },
    ]
    return {
      d: softPath(roughen(corners, random, { stray: 5 })),
      fill: TONES.bands[index % TONES.bands.length]!,
    }
  })
}

/** Long tapering streaks that drift together and part around the knot. */
function drawStreaks(width: number, knot: Point, random: Random): Mark[] {
  const drift = random() * 6
  const flow = (x: number, y: number) => {
    const push = Math.exp(-(((x - knot.x) / 26) ** 2) - ((y - knot.y) / 34) ** 2)
    return x + Math.sin(y / 150 + drift) * 4 + (x < knot.x ? -13 : 13) * push
  }
  const count = Math.round(width / 8)
  return Array.from({ length: count }, (_, index) => {
    const x = ((index + 0.2 + random() * 0.6) / count) * width
    const top = random() * 620 - 60
    const length = 110 + random() * 300
    const thickness = 0.6 + random() * 1.3
    const steps = Math.ceil(length / 28)
    const side = (sign: number) =>
      Array.from({ length: steps + 1 }, (_, step) => {
        const y = top + (length * step) / steps
        return { x: flow(x, y) + sign * thickness * Math.sin((Math.PI * step) / steps), y }
      })
    return {
      d: softPath([...side(-1), ...side(1).reverse()]),
      fill: TONES.streaks[Math.floor(random() * TONES.streaks.length)]!,
    }
  })
}

/** Short splits running in from the sawn ends, where a board dries out first. */
function drawCracks(width: number, height: number, random: Random): Mark[] {
  const split = (x: number, end: number, reach: number): Mark => ({
    d: `M${x - 1.6} ${end}Q${x + 1.5} ${end + reach * 0.5} ${x + 0.5} ${end + reach}Q${x + 2.4} ${end + reach * 0.4} ${x + 1.6} ${end}Z`,
    fill: TONES.crack,
  })
  return [
    split(width * (0.2 + random() * 0.12), -2, 20 + random() * 16),
    split(width * (0.7 + random() * 0.12), height + 2, -26 - random() * 22),
    split(width * (0.36 + random() * 0.1), height + 2, -14 - random() * 10),
  ]
}

/** Moss has settled where the board stays damp: the foot, and one shoulder. */
function drawMoss(width: number, height: number, random: Random): Mark[] {
  // Each patch spreads both ways from its centre along the edge, thinning out as it goes.
  const patches = [
    { x: 3, y: height - 3, towards: [[0.04, -1], [1, 0.02]], reach: 62, lumps: 26 },
    { x: width - 9, y: 21, towards: [[-0.72, -0.7], [0.3, 0.95]], reach: 24, lumps: 11 },
  ] as const
  const lumps = patches.flatMap((patch) =>
    Array.from({ length: patch.lumps }, (_, index) => {
      const [dx, dy] = patch.towards[index % 2]!
      const far = random() ** 1.7
      const aside = (random() - 0.5) * 7 * (1 - far)
      return {
        x: patch.x + dx * far * patch.reach + dy * aside,
        y: patch.y + dy * far * patch.reach + dx * aside,
        size: (1.6 + random() * 2.6) * (1.5 - far * 0.8),
      }
    }),
  )
  return TONES.moss.flatMap((fill, layer) =>
    lumps
      .filter((_, index) => index % (layer + 1) === 0)
      .map(({ x, y, size }) => ({
        d: softPath(
          blob({ x: x - layer * 0.8, y: y - layer * 1.3 }, size * (1.15 - layer * 0.32), size * (1 - layer * 0.3), random),
        ),
        fill,
      })),
  )
}
