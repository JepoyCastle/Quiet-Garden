import { TONES } from '../../ground/palette.ts'
import type { Point } from '../../ground/shapes.ts'
import { padPath } from './LilyPads.tsx'
import { POND_TONES } from './tones.ts'

const { pad: PAD, water: WATER, reed: REED } = POND_TONES

const RIMS = [1, 1.04, 0.97, 1.03, 0.98, 1.04, 0.96, 1.02, 1]
const RING: readonly (readonly [at: Point, radius: number, facing: number])[] = [
  [[33, 60], 15, 0.3],
  [[60, 45], 11, 1.3],
  [[97, 46], 14, 2.4],
  [[122, 67], 12, 3.2],
  [[109, 93], 16, 4],
  [[72, 102], 13, 5],
  [[36, 87], 13, 5.8],
]

const pads = (scale: number, dx: number, dy: number) =>
  RING.map(([[x, y], radius, facing]) => padPath([x + dx, y + dy], radius * scale, facing, RIMS)).join('')

const SHADOWS = pads(1, 2.5, 5)
const LEAVES = pads(1, 0, 0)
const LIGHTS = pads(0.78, -1.6, -1.6)

/** A place to plant: small pads around open water, and a reed that comes into leaf when noticed. */
export function PadRing({ number }: { number: number }) {
  // Turned over every other time, so they do not all look alike.
  const turned = number % 2 === 0 ? 'translate(150 0) scale(-1 1)' : undefined
  return (
    <>
      <g transform={turned}>
        <path
          d="M75 53C94 52 110 61 110 74C110 88 93 95 74 95C56 95 40 87 41 73C42 60 57 53 75 53Z"
          fill={WATER.light}
          opacity={0.7}
        />
        <path
          d="M72 66C84 63 97 67 98 74C98 82 86 85 75 84C64 83 57 79 58 73C59 69 65 67 72 66Z"
          fill={WATER.glint}
          opacity={0.75}
        />
        <path d={SHADOWS} fill={WATER.under} opacity={0.4} />
        <path d={LEAVES} fill={PAD.base} />
        <path d={LIGHTS} fill={PAD.light} />
      </g>
      <path d="M62 74C66 70 85 70 89 74C86 79 66 79 62 74Z" fill={WATER.deep} opacity={0.6} />
      <g className="empty-spot-twig">
        <path d="M72.5 75C73.5 55 72 38 74 16L77 16C76.5 38 78 56 77.5 75Q75 77 72.5 75Z" fill={REED.shade} />
        <path d="M72.5 75C73.5 55 72 38 74 16L75.4 16C74.4 38 75.4 56 74.8 76Q73.4 76 72.5 75Z" fill={REED.light} />
        <path d="M71 14C70.5 4 80.5 4 80 14L79.5 31C79 35 72 35 71.5 31Z" fill={REED.head} />
        <path d="M72.6 14C72.5 9 75 8 75.3 13L74.8 30L73 30Z" fill={REED.headLight} />
        <g className="empty-spot-sprig">
          <path d="M74 74C70 56 58 42 41 33C48 48 58 64 70 75Z" fill={REED.base} />
          <path d="M74 74C70 56 58 42 41 33C52 47 62 60 72 75Z" fill={REED.light} />
          <path d="M76 74C80 54 90 38 110 27C104 44 94 62 81 75Z" fill={REED.shade} />
          <path d="M76 74C80 54 90 38 110 27C99 42 88 58 78 75Z" fill={REED.base} />
          <path d="M75 6L76 -3L77 6Z" fill={TONES.wood.shade} />
        </g>
      </g>
    </>
  )
}
