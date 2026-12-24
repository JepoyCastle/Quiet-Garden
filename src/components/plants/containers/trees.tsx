import { closedPath, cos, cutEllipse, seededRandom, sin } from '../geometry.ts'
import type { Point } from '../geometry.ts'
import { Soil } from '../parts.tsx'
import { GroundShadow } from '../Pots.tsx'
import type { Container } from './types.ts'

const at1 = (value: number) => Math.round(value * 10) / 10

/**
 * Blades of grass standing along an arc of the ellipse around the mound, joined into one path.
 * Angles run clockwise from the right, so 180 to 360 is the far side.
 */
function grass(from: number, to: number, count: number, height: number, seed: number): string {
  const random = seededRandom(seed)
  let path = ''
  for (let i = 0; i < count; i++) {
    const angle = from + ((to - from) * (i + 0.5 * random())) / (count - 1)
    const x = 100 + cos(angle) * 64
    const y = 220 + sin(angle) * 11.5
    const tall = height * (0.6 + 0.55 * random())
    const lean = cos(angle) * 5 + (random() - 0.5) * 6
    const tip = `${at1(x + lean)} ${at1(y - tall)}`
    path +=
      `M${at1(x - 2)} ${at1(y + 1)}Q${at1(x - 1.6)} ${at1(y - tall * 0.5)} ${tip}` +
      `Q${at1(x + 2 + lean * 0.2)} ${at1(y - tall * 0.4)} ${at1(x + 2)} ${at1(y + 1)}Z`
  }
  return path
}

const PEBBLES = [
  { at: [47, 226], rx: 8.5, ry: 5.6, fill: '#b9b8a9', light: '#d3d1c3' },
  { at: [36, 221], rx: 5, ry: 3.6, fill: '#a5a797', light: '#c2c3b4' },
  { at: [153, 227], rx: 7.4, ry: 5, fill: '#aeb0a1', light: '#cccbbd' },
  { at: [140, 231], rx: 4.4, ry: 3, fill: '#c0bdae', light: '#d9d6c8' },
] as const

/** A low heap of earth in the orchard grass: the tree stands straight in the ground. */
function GrassyMound() {
  return (
    <>
      <GroundShadow rx={60} />
      <path className="ink" d={grass(178, 362, 26, 11, 3) + cutEllipse(100, 221, 66, 13, 5, 0.04)} fill="#839f66" />
      <path
        d={closedPath([
          [43, 221],
          [56, 213],
          [74, 207],
          [97, 204],
          [122, 206],
          [143, 212],
          [157, 221],
          [140, 228],
          [100, 231],
          [60, 228],
        ])}
        fill="var(--soil)"
      />
      <path
        d={closedPath([
          [50, 219],
          [60, 213],
          [76, 208.5],
          [98, 206],
          [116, 208],
          [104, 212],
          [84, 214],
          [68, 219],
        ])}
        fill="var(--soil-light)"
      />
      <path
        d={closedPath([
          [130, 209],
          [143, 213],
          [155, 221],
          [140, 227],
          [104, 230],
          [118, 225],
          [134, 219],
        ])}
        fill="var(--soil-deep)"
      />
      <path
        d={[
          cutEllipse(72, 222, 3, 1.9, 7, 0.1),
          cutEllipse(86, 226, 2.2, 1.5, 8, 0.1),
          cutEllipse(121, 215, 2.6, 1.7, 9, 0.1),
          cutEllipse(63, 217, 1.9, 1.3, 10, 0.1),
        ].join('')}
        fill="var(--soil-deep)"
      />
      <path d={grass(2, 178, 34, 11, 11)} fill="#6f8c55" />
      <path d={grass(8, 176, 24, 8.5, 17)} fill="#a5bd7f" />
      {PEBBLES.map(({ at: [x, y], rx, ry, fill, light }) => (
        <g key={x}>
          <path className="ink" d={cutEllipse(x, y, rx, ry, x, 0.06)} fill={fill} />
          <path d={cutEllipse(x - rx * 0.2, y - ry * 0.28, rx * 0.62, ry * 0.5, x + 1, 0.08)} fill={light} />
        </g>
      ))}
    </>
  )
}

/** Half width of the barrel at a height between the rim (0) and the foot (1). */
const bulge = (t: number) => 52 - 8 * t ** 1.6

/** A band around the front of the barrel between two heights. */
function hoop(top: number, bottom: number, from = -1, to = 1): string {
  const along = (t: number, side: number): Point => [
    100 + side * (bulge(t) + 0.8),
    197 + t * 27 + Math.sqrt(Math.max(0, 1 - side * side)) * 11.5,
  ]
  const steps = Array.from({ length: 7 }, (_, i) => from + ((to - from) * i) / 6)
  const edge = [
    ...steps.map((side) => along(top, side)),
    ...steps.map((side) => along(bottom, side)).reverse(),
  ]
  return `M${edge.map(([x, y]) => `${at1(x)} ${at1(y)}`).join('L')}Z`
}

/** An old wooden half barrel with two hoops, for trees that live outside the orchard. */
function HalfBarrel() {
  const seams = [-0.86, -0.6, -0.3, 0.02, 0.34, 0.63, 0.88]
  return (
    <>
      <GroundShadow rx={46} />
      <path
        className="ink"
        d="M48 197C48 208 51 218 56 226C70 238 130 238 144 226C149 218 152 208 152 197Z"
        fill="#a67f5b"
      />
      <path d="M48 197C48 208 51 218 56 226L68 231.5C62 222 60 212 60 201Z" fill="#c09a73" />
      <path d="M124 203C126 214 123 226 117 234.6C129 233.4 138 231 144 226C149 218 152 208 152 197Z" fill="#83613f" />
      <g fill="#694c35">
        {seams.map((side) => {
          const lift = Math.sqrt(1 - side * side)
          const [top, foot] = [at1(100 + side * 52), at1(100 + side * 44.5)]
          const [y, low] = [at1(197 + lift * 12), at1(225.6 + lift * 9)]
          return <path key={side} d={`M${top - 1} ${y}h2L${foot + 0.5} ${low}h-1Z`} />
        })}
      </g>
      <path d={hoop(0.2, 0.36) + hoop(0.7, 0.86)} fill="#6d6f66" />
      <path d={hoop(0.2, 0.36, -0.97, -0.35) + hoop(0.7, 0.86, -0.97, -0.35)} fill="#969789" />
      <path d={hoop(0.2, 0.36, 0.55, 0.98) + hoop(0.7, 0.86, 0.55, 0.98)} fill="#54564f" />
      <path className="ink" d={cutEllipse(100, 196, 53, 14, 81, 0.012)} fill="#cba67d" />
      <path d="M100 210C124 209.6 146 204.6 152.6 197C151 206 126 212.6 100 212.6Z" fill="#8c6947" />
      <path d={cutEllipse(100, 195.6, 47.5, 11, 82, 0.012)} fill="#5a4231" />
      <Soil at={[100, 197]} rx={46} ry={9.6} />
    </>
  )
}

export const MOUND: Container = { soil: [100, 214], Pot: GrassyMound, twine: null }

export const HALF_BARREL: Container = {
  soil: [100, 196],
  Pot: HalfBarrel,
  twine: { left: 49, right: 151, y: 203, sag: 17 },
}
