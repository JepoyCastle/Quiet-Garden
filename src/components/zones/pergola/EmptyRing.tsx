import { TONES } from '../../ground/palette.ts'
import { PERGOLA_TONES } from './tones.ts'

const { rope, lavender } = PERGOLA_TONES

/**
 * A coil of rope on the plank, waiting for a pot, and a loop of string on the hook above it.
 * The sprig in the coil opens when noticed (see GardenPlot.css).
 */
export function EmptyRing({ number }: { number: number }) {
  const turned = number % 2 === 0 ? 'translate(150 0) scale(-1 1)' : undefined
  return (
    <>
      <path
        d="M73 -136C69 -124 64 -116 66 -107C68 -99 81 -99 83 -107C85 -116 80 -125 77 -136"
        fill="none"
        stroke={rope.light}
        strokeWidth={2.6}
        strokeLinecap="round"
        pointerEvents="none"
      />
      <g transform={turned}>
        <path d="M42 68C44 58 62 55 78 55C98 55 113 60 114 68C113 78 96 81 78 81C58 81 42 77 42 68Z" fill={lavender.shade} opacity={0.3} />
        <path
          d="M39 65C40 55 58 51 75 51C94 51 110 56 111 65C110 75 94 78 75 78C56 78 40 74 39 65ZM52 65C54 69 64 71 75 71C87 71 97 69 98 65C97 60 87 58 75 58C64 58 54 60 52 65Z"
          fill={rope.shade}
          fillRule="evenodd"
        />
        <path
          d="M39 64C40 54 58 50 75 50C94 50 110 55 111 64C110 70 94 74 75 74C56 74 40 70 39 64ZM50 63C53 67 64 69 75 69C87 69 97 67 99 63C97 58 87 56 75 56C64 56 53 58 50 63Z"
          fill={rope.light}
          fillRule="evenodd"
        />
        <path
          d="M43 60l5 5M51 55l5 5M62 52l4 4M74 51l3 4M86 52l1 4M97 54l-2 4M106 59l-5 4M47 69l5-3M59 72l4-3M72 73l3-4M85 73l1-4M97 70l-1-3"
          stroke={rope.shade}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
      </g>
      <g className="empty-spot-twig">
        <path d="M72 66C73 52 71 40 74 22L78 22.5C76 40 79 52 78 66Q75 68 72 66Z" fill={TONES.wood.deep} />
        <path d="M72 66C73 52 71 40 74 22L76 22C74 40 76 52 75 67Q73 67 72 66Z" fill={TONES.wood.light} />
        <g className="empty-spot-sprig">
          <path d="M76 25C76 12 84 4 97 3C97 17 88 25 76 25Z" fill={TONES.leaf.light} />
          <path d="M76 25C82 16 89 9 97 3C97 17 88 25 76 25Z" fill={TONES.leaf.base} />
          <path d="M75 28C66 26 59 19 58 9C69 10 76 17 75 28Z" fill={TONES.leaf.pale} />
          <path d="M77 46C84 38 92 36 101 38C97 46 88 50 77 50Z" fill={TONES.leaf.light} />
        </g>
      </g>
    </>
  )
}
