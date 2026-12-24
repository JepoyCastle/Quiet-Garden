import { TONES } from '../../ground/palette.ts'

/** Freshly dug earth and a stake for a young tree, which comes into leaf when noticed (see GardenPlot.css). */
export function DugRing({ number }: { number: number }) {
  // Every other ring is turned the other way round, so they do not all look alike.
  const turned = number % 2 === 0 ? 'translate(150 0) scale(-1 1)' : undefined
  return (
    <>
      <g transform={turned}>
        <path
          d="M33 63C40 51 57 47 74 47C93 46 113 52 119 64C126 75 118 88 102 93C86 98 62 98 47 92C33 87 26 75 33 63Z"
          fill={TONES.soil.deep}
        />
        <path
          d="M31 66C35 53 51 47 68 47C76 43 89 45 95 49C108 50 118 57 121 66C126 76 118 85 106 88C96 95 82 92 74 93C61 96 49 92 44 87C33 84 27 76 31 66ZM49 69C48 77 60 83 75 83C90 83 102 78 101 69C100 61 88 57 75 57C61 57 50 61 49 69Z"
          fillRule="evenodd"
          fill={TONES.soil.base}
        />
        <path
          d="M34 63C40 53 53 49 67 49C76 45 87 47 94 51C104 52 113 56 117 62C108 60 101 58 93 56C84 52 70 53 62 55C51 56 41 60 34 63ZM36 78C44 82 50 86 60 87C70 90 80 87 92 87C101 86 110 82 118 76C115 83 108 85 102 87C94 92 82 90 74 91C62 93 52 90 46 85C41 84 38 81 36 78Z"
          fill={TONES.soil.light}
        />
        <path
          d="M46 57C50 53 58 53 62 55C58 58 51 60 46 57ZM86 50C91 48 97 51 98 54C93 56 87 54 86 50ZM53 86C58 84 65 86 68 89C62 91 56 90 53 86ZM98 86C102 82 109 82 111 84C108 88 102 89 98 86Z"
          fill={TONES.soil.pale}
        />
        <path d="M55 70C60 63 90 62 96 69C98 76 88 80 76 80C63 80 53 77 55 70Z" fill={TONES.soil.shade} opacity={0.65} />
        <path d="M66 71C68 67 83 67 85 71C86 75 80 77 75 77C70 77 65 75 66 71Z" fill={TONES.soil.hole} />
        <path
          d="M24 80l6-3 5 4-5 4-6-1zM121 90l5-3 5 3-4 4-6-1zM54 98l5-2 4 3-4 3-5-1zM109 50l5-2 3 3-5 2z"
          fill={TONES.soil.light}
        />
      </g>
      <g className="empty-spot-twig">
        <path d="M71 73C71 48 70 26 71 6L79 5C80 28 80 50 80 73Q75 77 71 73Z" fill={TONES.wood.shade} />
        <path d="M71 73C71 48 70 26 71 6L75.5 5.5C75.5 30 75.5 52 75.5 75Q72 75 71 73Z" fill={TONES.wood.pale} />
        <path d="M70 7L75 2L80 6L75 9Z" fill={TONES.wood.pale} />
        <path d="M69.5 27C73 30 78 30 81.5 27L81.5 32C78 35 73 35 69.5 32Z" fill={TONES.can.pale} />
        <g className="empty-spot-sprig">
          <path d="M76 58C82 54 87 46 88 38L91 39C90 48 85 58 77 63Z" fill={TONES.leaf.shade} />
          <path d="M89 41C86 30 92 21 104 18C107 30 101 40 89 41Z" fill={TONES.leaf.light} />
          <path d="M89 41C93 33 98 25 104 18C107 30 101 40 89 41Z" fill={TONES.leaf.base} />
          <path d="M87 46C79 45 72 39 71 29C81 29 88 36 87 46Z" fill={TONES.leaf.pale} />
        </g>
      </g>
    </>
  )
}
