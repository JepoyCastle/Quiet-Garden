import { TONES } from '../ground/palette.ts'

/** Loose earth, a few strokes of the rake, a dibbled hole and the clods that came out of it. */
function TurnedSoil() {
  return (
    <>
      <path
        d="M40 58C52 50 66 55 80 51C97 47 115 53 120 62C131 66 129 79 118 85C107 95 90 90 77 95C60 99 42 95 35 87C22 83 21 69 31 65C33 61 36 60 40 58Z"
        fill={TONES.soil.shade}
        opacity={0.85}
      />
      <path
        d="M28 77C40 72 50 75 60 80C50 78 39 78 30 81ZM36 88C48 82 62 84 74 90C62 88 48 88 39 91ZM86 90C96 83 108 82 119 80C110 86 98 88 88 93ZM42 62C50 58 58 59 64 62C57 62 49 63 43 65Z"
        fill={TONES.soil.deep}
        opacity={0.5}
      />
      <path
        d="M29 80C40 76 50 78 60 82C50 81 40 81 31 84ZM38 91C49 86 62 87 73 92C61 91 49 91 41 94ZM88 93C98 87 109 85 119 82C111 88 99 91 90 95Z"
        fill={TONES.soil.light}
      />
      <path
        d="M87 63C88 57 95 55 99 58C104 54 112 57 112 62C117 64 116 71 110 72C104 76 93 75 90 71C86 70 85 65 87 63Z"
        fill={TONES.soil.shade}
      />
      <path
        d="M88 62C89 57 95 55 99 58C104 54 111 57 111 61C107 60 105 64 101 63C98 66 92 67 88 62Z"
        fill={TONES.soil.light}
      />
      <path d="M98 58C102 55 108 56 110 59C106 58 103 60 98 58ZM89 61C91 57 95 57 97 59C94 60 92 62 89 61Z" fill={TONES.soil.pale} />
      <path d="M118 71l6-2 4 4-5 3-5-1zM48 55l5-2 4 3-5 2zM24 71l5-2 3 3-5 3zM80 97l5-2 4 3-5 2z" fill={TONES.soil.light} />
      <path
        d="M71 63C77 62 83 65 84 69C84 74 79 77 73 76C67 76 64 73 64 69C64 66 67 63 71 63Z"
        fill={TONES.soil.hole}
      />
      <path d="M64 70C65 74 69 76 73 76C79 77 84 74 84 69C87 73 82 80 73 80C65 80 61 74 64 70Z" fill={TONES.soil.light} />
    </>
  )
}

/** A bare twig stuck in turned soil. Its arms and leaves open when noticed (see GardenPlot.css). */
export function TwigInSoil({ number }: { number: number }) {
  // Every other patch is turned the other way round, so they do not all look alike.
  const turned = number % 2 === 0 ? 'translate(148 0) scale(-1 1)' : undefined
  return (
    <>
      <g transform={turned}>
        <TurnedSoil />
      </g>
      <g className="empty-spot-twig">
        <path d="M71 71C73 56 69.5 42 73 19L78 20C76 40 80 54 78 71Q75 73 71 71Z" fill={TONES.wood.deep} />
        <path d="M71 71C73 56 69.5 42 73 19L75.5 19.5C73 42 76 56 74.5 72Q72 72 71 71Z" fill={TONES.wood.light} />
        <path d="M76 52C81 49 85 44 86 39L89 41C88 47 83 53 77 57Z" fill={TONES.wood.shade} />
        <g className="empty-spot-sprig">
          <path d="M54 42C67 37 82 41 97 34.5L98 39C82 45 68 42 55 46.5Z" fill={TONES.wood.shade} />
          <path d="M54 42C67 37 82 41 97 34.5L97.5 36.8C82 43 68 39.5 54.5 44Z" fill={TONES.wood.light} />
          <path d="M75 22C74 10 82 3 94 3C94 15 86 22 75 22Z" fill={TONES.leaf.light} />
          <path d="M75 22C81 15 87 9 94 3C94 15 86 22 75 22Z" fill={TONES.leaf.base} />
          <path d="M75 25C67 23 60 17 60 8C70 9 76 15 75 25Z" fill={TONES.leaf.pale} />
        </g>
      </g>
    </>
  )
}
