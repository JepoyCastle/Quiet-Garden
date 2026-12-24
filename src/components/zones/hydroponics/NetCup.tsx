import { TONES } from '../../ground/palette.ts'
import { KITCHEN_TONES } from './tones.ts'

const { wood, shade } = KITCHEN_TONES
const { sage, leaf } = TONES

/** An empty net cup sunk into the shelf, with a plant label that comes into leaf when noticed. */
export function NetCup({ number }: { number: number }) {
  const turned = number % 2 === 0 ? 'translate(150 0) scale(-1 1)' : undefined
  return (
    <>
      <g transform={turned}>
        <path d="M40 68C44 59 60 56 78 56C98 56 114 61 117 68C115 77 98 80 78 80C58 80 43 77 40 68Z" fill={shade} opacity={0.32} />
        <path d="M41 65C43 55 58 50 75 50C92 50 107 55 109 65C107 75 92 79 75 79C58 79 43 75 41 65Z" fill={sage.shade} />
        <path d="M41 62C43 52 58 47 75 47C92 47 107 52 109 62C107 72 92 76 75 76C58 76 43 72 41 62Z" fill={sage.light} />
        <path d="M41 62C43 52 58 47 75 47C80 47 86 47.5 90 48.5C70 48 50 53 47 64C49 68 53 70.5 57 72.5C48 70 42 66 41 62Z" fill={sage.pale} />
        <path d="M50 62C52 55 63 52 75 52C87 52 98 55 100 62C98 69 87 72 75 72C63 72 52 69 50 62Z" fill={sage.deep} />
        <path d="M56 58L60 56L62 68L58 67ZM68 54L72 53.5L72.5 70L68.5 69.5ZM80 53.5L84 54L82 70L78 70ZM92 56L95 58L92 67L88 68.5Z" fill={sage.base} />
      </g>
      <g className="empty-spot-twig">
        <path d="M70 66C71 52 69 38 70 24C71 17 80 17 81 24C81 38 80 52 80 66Q75 69 70 66Z" fill={wood.shade} />
        <path d="M70 66C71 52 69 38 70 24C71 17 78 17 78 24C78 38 77 52 77 67Q73 68 70 66Z" fill={wood.light} />
        <g className="empty-spot-sprig">
          <path d="M75 22C74 10 82 2 95 1C95 14 87 22 75 22Z" fill={leaf.light} />
          <path d="M75 22C81 14 88 7 95 1C95 14 87 22 75 22Z" fill={leaf.base} />
          <path d="M74 25C65 23 58 16 57 6C68 7 75 14 74 25Z" fill={leaf.pale} />
        </g>
      </g>
    </>
  )
}
