import { TONES } from './palette.ts'
import type { Point } from './shapes.ts'

/** Left out by the path for whoever comes by next. */
export function WateringCan({ at: [x, y] }: { at: Point }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-26 1C-8 -6 38 -4 58 4C62 11 30 16 4 14C-18 13 -32 8 -26 1Z" fill={TONES.shadow} opacity={0.24} />
      <path d="M-20 -30C-42 -42 -46 -14 -20 -8L-21 -13C-36 -17 -35 -33 -20 -25Z" fill={TONES.can.shade} />
      <path d="M18 -10C30 -14 36 -24 43 -38L49 -35C44 -19 36 -6 19 -1Z" fill={TONES.can.shade} />
      <path d="M18 -10C30 -14 36 -24 43 -38L45.5 -37C39 -22 31 -10 18 -6Z" fill={TONES.can.base} />
      <path d="M37 -41L52 -34L55 -40L41 -47Z" fill={TONES.can.light} />
      <path d="M-22 -33L-21 3C-14 10 13 11 21 3L22 -33Z" fill={TONES.can.base} />
      <path d="M-22 -33L-21 3C-18 6 -13 8 -8 8L-9 -30Z" fill={TONES.can.light} />
      <path d="M11 -30L10 8C15 7 19 6 21 3L22 -33Z" fill={TONES.can.shade} />
      <path d="M-22 -33C-18 -40 18 -41 22 -33C18 -26 -17 -26 -22 -33Z" fill={TONES.can.deep} />
      <path d="M-22 -33C-18 -26 18 -26 22 -33L22 -30C17 -23 -17 -23 -22 -30Z" fill={TONES.can.pale} />
      <path d="M-13 -35C-11 -57 13 -58 15 -36L11 -35C9 -51 -7 -51 -9 -34Z" fill={TONES.can.shade} />
      <path d="M-21.5 -12C-12 -6 12 -6 21.5 -12L21.4 -9C12 -3 -12 -3 -21.4 -9Z" fill={TONES.can.shade} opacity={0.7} />
    </g>
  )
}
