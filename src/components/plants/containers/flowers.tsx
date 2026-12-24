import { TONES } from '../../ground/palette.ts'
import { closedPath, cutEllipse } from '../geometry.ts'
import type { Point } from '../geometry.ts'
import { GroundShadow } from '../Pots.tsx'
import type { Container } from './types.ts'

const { water } = TONES

/** The pond itself holds the water lily: only its shadow and one soft ring on the water. */
function OpenWater() {
  return (
    <>
      <path
        d={cutEllipse(100, 209, 95, 25, 11, 0.012) + cutEllipse(100, 209, 91, 22.6, 12, 0.012)}
        fillRule="evenodd"
        fill={water.pale}
        opacity="0.42"
      />
      <path d={cutEllipse(104, 213, 83, 20, 13, 0.03)} fill={water.deep} opacity="0.2" />
      <path d={cutEllipse(103, 212, 76, 17, 14, 0.03)} fill={water.deep} opacity="0.24" />
    </>
  )
}

/**
 * Water lily on dry land: a wide stoneware bowl, dipped in blue-green glaze, full of water. Deep
 * enough to show below the pads that spill over its rim when the lily is full-grown.
 */
function GlazedBasin() {
  return (
    <>
      <GroundShadow rx={48} />
      <path
        className="ink"
        d="M31 194C32 212 45 226 66 232C86 237 114 237 134 232C155 226 168 212 169 194Z"
        fill="#c7ad8b"
      />
      <path d="M143 200C139 218 127 230 110 235.4C119 235.2 127 233.8 134 232C155 226 168 212 169 194Z" fill="#a58a6b" />
      <path
        d="M31 194C31.6 202 34.6 209 39.5 214C44 217.5 46 213.5 50 214.5C55 215.8 55 222 60 222.6C65 223 65.5 217.5 70.5 218C76 218.6 76.5 224.6 82 224.8C87 225 87.5 220 93 220C98.5 220 100 224 105 224C110.5 224 111 218.6 116.5 218.4C121.5 218.2 123 222.6 128 221.6C133 220.4 133 215 138 214.6C143 214.2 145 217.4 150 214.4C159 209 168 204 169 194Z"
        fill="#7f9f9c"
      />
      <path
        d="M146 198C143.6 204 140.6 210 138 214.6C143 214.2 145 217.4 150 214.4C159 209 168 204 169 194Z"
        fill="#5f7f80"
      />
      <path d="M31 194C31.6 202 34.6 209 39.5 214C42 216 44 215.6 46 214.6C42.4 209 41 203 41.6 196Z" fill="#a3bdb5" />
      <path className="ink" d={cutEllipse(100, 194.5, 70, 17, 15, 0.01)} fill="#9db8b0" />
      <path d="M100 211.6C132 211.2 160 205 168.6 196C166 204 138 213 100 213Z" fill="#5f7f80" />
      <path d={cutEllipse(100, 194, 64.5, 14, 16, 0.01)} fill="#4f7076" />
      <path d={cutEllipse(100, 196, 63, 12.2, 17, 0.01)} fill={water.base} />
      <path
        d={closedPath([
          [48, 197],
          [62, 190.5],
          [92, 187.5],
          [120, 189],
          [98, 192],
          [74, 196],
          [60, 201],
        ])}
        fill={water.light}
      />
    </>
  )
}

/** Three courses of cedar slats, with the ends of the side slats showing in between. */
const COURSES = [189, 205, 221] as const
const SIDE_ENDS = [197, 213] as const

/** Chips of bark, heaped a little higher in the middle. */
const BARK: readonly (readonly [x: number, y: number, r: number, tone: number])[] = [
  [68, 181, 6, 0],
  [80, 177, 6.5, 1],
  [93, 175, 6.5, 2],
  [107, 175.5, 6.5, 0],
  [120, 177.5, 6.5, 1],
  [132, 181, 6, 2],
  [62, 187, 5.5, 1],
  [75, 186, 6.5, 2],
  [88, 183, 7, 0],
  [101, 183, 7, 1],
  [114, 184, 7, 2],
  [126, 187, 6.5, 0],
  [138, 187, 5.5, 1],
  [82, 190, 6, 1],
  [96, 190, 6, 2],
  [109, 190.5, 6, 0],
]
const BARK_TONES = ['#8f6b50', '#a98462', '#6f5140'] as const

/** A rough chip, wider than tall. */
function chip(x: number, y: number, r: number): string {
  const tip = (x * 7 + y * 3) % 5
  const corners: Point[] = [
    [x - r, y + 1],
    [x - r * 0.5, y - r * 0.6 - tip * 0.2],
    [x + r * 0.7, y - r * 0.5],
    [x + r, y + 0.6],
    [x + r * 0.3, y + r * 0.6],
    [x - r * 0.6, y + r * 0.5],
  ]
  return closedPath(corners)
}

/** The slatted basket is open enough for an orchid's roots to breathe. */
function CedarBasket() {
  return (
    <>
      <path className="ink" d="M62 175L138 175L149 196L145 229L55 229L51 196Z" fill="#54402f" />
      <path
        d={[
          [70, 201, 5],
          [88, 200.5, 6],
          [109, 201.5, 5.5],
          [128, 200.5, 5.5],
          [77, 217, 6],
          [98, 216.5, 5],
          [120, 217, 6],
        ]
          .map(([x, y, r]) => chip(x!, y!, r!))
          .join('')}
        fill={BARK_TONES[0]}
      />
      <path className="ink" d="M60 172L140 172.6L139 178.4L61 178Z" fill="#a5835f" />
      <path className="ink" d="M59 171L66 171L58 190L49 190Z" fill="#c9a47a" />
      <path className="ink" d="M134 171L141 171L151 190L142 190Z" fill="#a27c58" />
      <path className="ink" d={BARK.map(([x, y, r]) => chip(x, y, r)).join('')} fill={BARK_TONES[2]} />
      <g>
        {BARK_TONES.map((tone, index) => (
          <path
            key={tone}
            d={BARK.filter(([, , , kind]) => kind === index)
              .map(([x, y, r]) => chip(x, y, r))
              .join('')}
            fill={tone}
          />
        ))}
      </g>
      {SIDE_ENDS.map((y) => (
        <g key={y}>
          <path className="ink" d={`M50 ${y - 1}L60 ${y - 1}L60 ${y + 9}L50 ${y + 9}Z`} fill="#dcbd92" />
          <path className="ink" d={`M140 ${y - 1}L150 ${y - 1}L150 ${y + 9}L140 ${y + 9}Z`} fill="#b18a63" />
          <path d={`M53 ${y + 2}L57 ${y + 2}L57 ${y + 6}L53 ${y + 6}ZM143 ${y + 2}L147 ${y + 2}L147 ${y + 6}L143 ${y + 6}Z`} fill="#93704f" />
        </g>
      ))}
      {COURSES.map((y, index) => (
        <g key={y}>
          <path
            className="ink"
            d={`M43 ${y + 0.6}L100 ${y - 0.4}L157 ${y + 0.4}L157.6 ${y + 8.4}L100 ${y + 9}L42.6 ${y + 8.6}Z`}
            fill="#c39a6f"
          />
          <path d={`M43 ${y + 0.6}L100 ${y - 0.4}L150 ${y + 0.3}L96 ${y + 3}L43 ${y + 3.4}Z`} fill="#dcb98d" />
          <path
            d={`M118 ${y + 9}L122 ${y}L157 ${y + 0.4}L157.6 ${y + 8.4}Z`}
            fill="#a27c58"
          />
          <path
            d={`M${58 + index * 9} ${y + 6}L${86 + index * 7} ${y + 5.4}L${74 + index * 8} ${y + 6.8}Z`}
            fill="#93704f"
          />
        </g>
      ))}
    </>
  )
}

const RING: Point = [100, 11]

/** Jute, drawn like the twine of the name tags. It runs from a knot on the basket toward the ring. */
function Cord({ from: [x, y], upTo = RING[1] + 3 }: { from: Point; upTo?: number }) {
  const share = (y - upTo) / (y - RING[1])
  const line = `M${x} ${y}L${x + (RING[0] - x) * share} ${upTo}`
  return (
    <>
      <g fill="none">
        <path d={line} stroke="#5f4836" strokeWidth="4.2" />
        <path d={line} stroke="#cfb083" strokeWidth="2" />
      </g>
      <path d={cutEllipse(x, y, 3.4, 3, 18, 0.06)} fill="#cfb083" stroke="#5f4836" strokeWidth="1.4" />
    </>
  )
}

const FRONT_CORNERS: readonly Point[] = [
  [50, 191],
  [150, 191],
]

/** Hangs free, so it throws no shadow on the ground. */
function HangingBasket() {
  return (
    <>
      <Cord from={[100, 175]} />
      {FRONT_CORNERS.map((corner) => (
        <Cord key={corner[0]} from={corner} />
      ))}
      <circle cx={RING[0]} cy={RING[1]} r="4.6" fill="none" stroke="#4b4536" strokeWidth="5" />
      <circle cx={RING[0]} cy={RING[1]} r="4.6" fill="none" stroke="#c9a55c" strokeWidth="2" />
      <CedarBasket />
    </>
  )
}

/**
 * The two near cords pass in front of the leaves. Higher up the flowers lean out between them,
 * so from there on the cords are behind the plant.
 */
function FrontCords() {
  return FRONT_CORNERS.map((corner) => <Cord key={corner[0]} from={corner} upTo={138} />)
}

function StandingBasket() {
  return (
    <>
      <GroundShadow rx={48} />
      <CedarBasket />
    </>
  )
}

const BARK_SURFACE: Point = [100, 185]
const BASKET_TWINE = { left: 44, right: 156, y: 205, sag: 13 }

export const FLOATING: Container = { Pot: OpenWater, soil: [100, 206], twine: null, floats: true }
export const BASIN: Container = {
  Pot: GlazedBasin,
  soil: [100, 196],
  // Low around the bowl, below the pads that spill over its rim.
  twine: { left: 42, right: 158, y: 216, sag: 11 },
}
export const HANGING_BASKET: Container = {
  Pot: HangingBasket,
  Front: FrontCords,
  soil: BARK_SURFACE,
  twine: BASKET_TWINE,
}
export const ORCHID_BASKET: Container = { Pot: StandingBasket, soil: BARK_SURFACE, twine: BASKET_TWINE }
