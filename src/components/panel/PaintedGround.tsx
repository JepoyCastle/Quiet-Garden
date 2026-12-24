import type { PlantMood } from '../../lib/types.ts'

interface PaintedGroundProps {
  mood: PlantMood
  raining: boolean
}

/** A quick patch of paint on the board for the portrait to stand on. */
export function PaintedGround({ mood, raining }: PaintedGroundProps) {
  return (
    <svg
      viewBox="0 0 280 200"
      preserveAspectRatio="none"
      className="painted-ground"
      data-mood={mood}
      data-raining={raining}
      aria-hidden="true"
    >
      <path
        className="painted-ground__air"
        d="M9 14C38 6 64 12 98 8c42-5 84 1 118-2 22-2 42 2 56 8 5 22 1 40 3 62 2 30-3 54 0 84-1 14-3 22-6 30-34 7-70 1-104 5-46 4-88-2-128 1C24 197 14 194 7 189 3 160 9 138 6 108 3 74 8 44 9 14Z"
      />
      <path
        className="painted-ground__far"
        d="M6 122C40 108 66 118 100 110c40-9 72 4 108-4 26-5 46-2 67 5 1 18-3 34 0 49-1 14-3 22-6 30-34 7-70 1-104 5-46 4-88-2-128 1C24 197 14 194 7 189 4 166 7 144 6 122Z"
      />
      <path
        className="painted-ground__near"
        d="M6 156C44 146 80 154 124 148c52-7 100 4 151-1 0 5-1 9 0 13-1 14-3 22-6 30-34 7-70 1-104 5-46 4-88-2-128 1C24 197 14 194 7 189 5 178 5 167 6 156Z"
      />
    </svg>
  )
}
