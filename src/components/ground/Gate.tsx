import { TONES } from './palette.ts'
import type { Point } from './shapes.ts'

const PICKETS = [
  { x: -39, top: -62 },
  { x: -24, top: -69 },
  { x: -9, top: -73 },
  { x: 6, top: -74 },
  { x: 21, top: -70 },
  { x: 35, top: -63 },
]

function Post({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M-9 2L-8 -84L8 -86L9 1Q0 6 -9 2Z" fill={TONES.wood.shade} />
      <path d="M-9 2L-8 -84L1 -85L1 4Q-5 4 -9 2Z" fill={TONES.wood.base} />
      <path d="M-11 -84L-7 -92L8 -94L12 -86L2 -81Z" fill={TONES.wood.pale} />
      <path d="M-5 -60Q-3 -40 -5 -14" stroke={TONES.wood.shade} strokeWidth={1.6} fill="none" opacity={0.6} />
    </g>
  )
}

/** The wooden garden gate where the path begins. */
export function Gate({ at: [x, y] }: { at: Point }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-62 2L66 -2L92 20L-34 24Z" fill={TONES.shadow} opacity={0.2} />
      <path d="M-46 -20L46 -23L46 -15L-46 -12Z" fill={TONES.wood.deep} />
      <path d="M-46 -51L46 -54L46 -46L-46 -43Z" fill={TONES.wood.deep} />
      <path d="M-44 -14L36 -52L42 -46L-38 -8Z" fill={TONES.wood.deep} />
      {PICKETS.map(({ x: left, top }, index) => (
        <g key={left}>
          <path
            d={`M${left - 5} ${-4 + (index % 2)}L${left - 5.5} ${top + 6}L${left + 0.5} ${top - 1}L${left + 6} ${top + 5}L${left + 5} ${-5 + (index % 3)}Z`}
            fill={index % 2 ? TONES.wood.light : TONES.wood.base}
          />
          <path
            d={`M${left - 5} ${-4 + (index % 2)}L${left - 5.5} ${top + 6}L${left - 1.5} ${top + 2}L${left - 1.5} -5Z`}
            fill={TONES.wood.pale}
          />
        </g>
      ))}
      <Post x={-55} />
      <Post x={55} />
    </g>
  )
}
