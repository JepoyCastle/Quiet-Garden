import type { PlotLayout } from '../../../lib/layouts/index.ts'
import { TONES } from '../../ground/palette.ts'
import { between, blob, closedPath, seededRandom, straightPath, tuft } from '../../ground/shapes.ts'
import type { Point } from '../../ground/shapes.ts'
import { FRAMES, POST_HALF, rowsOf } from './frame.ts'
import { bunch } from './leaves.ts'
import { PERGOLA_TONES } from './tones.ts'

const { floor, flag, lavender } = PERGOLA_TONES
const SPILL = 900

/** Old flags with moss between them, laid in rows that grow deeper towards us. */
function paving(width: number, y: number) {
  const random = seededRandom(width + 83)
  const stones = { edge: '', base: '', light: '', pale: '' }
  const middle = width / 2
  // Joints run away from us, so everything closes in towards the hedge.
  const onFloor = (across: number, at: number): Point => [middle + across * (1 + (at - y) / 420), at]
  const reach = middle - 6
  let row = y + 11
  for (let deep = 15; row < y + 620; deep *= 1.27) {
    const far = row + 2
    const near = row + deep - 1.5 - deep * 0.04
    for (let x = -reach - between(random, 0, 90); x < reach; ) {
      const long = between(random, 96, 196)
      // The paving frays at its sides instead of ending in a line.
      const outside = Math.max(0, Math.abs(x + long / 2) - reach + 70) / 110
      if (random() > outside) {
        const nudge = () => between(random, -2.6, 2.6)
        const [from, to] = [x + 3, x + long - 3]
        const corners: Point[] = [
          onFloor(from + 3 + nudge(), far), onFloor((from + to) / 2 + nudge() * 8, far - 1),
          onFloor(to - 3 + nudge(), far), onFloor(to + nudge() * 0.6, (far + near) / 2),
          onFloor(to - 4 + nudge(), near), onFloor((from + to) / 2 + nudge() * 8, near + 1),
          onFloor(from + 4 + nudge(), near), onFloor(from + nudge() * 0.6, (far + near) / 2),
        ]
        const tone = random() < 0.42 ? 'base' : random() < 0.75 ? 'light' : 'pale'
        const lip = 1.5 + deep * 0.05
        stones.edge += straightPath([
          onFloor(from + 3, (far + near) / 2), onFloor(to - 2, (far + near) / 2),
          onFloor(to - 6, near + lip), onFloor(from + 7, near + lip),
        ])
        stones[tone] += closedPath(corners)
      }
      x += long
    }
    row += deep
  }
  return stones
}

/** The floor the pergola stands on; `y` is the line where it meets the hedge. */
export function Floor({ layout, y }: { layout: PlotLayout; y: number }) {
  const { width } = rowsOf(layout)
  const { posts } = FRAMES[layout]
  const random = seededRandom(width + 47)
  const [left, right] = [-SPILL, width + SPILL]
  const stones = paving(width, y)
  const edge: Point[] = []
  for (let x = left; x <= right; x += 60) edge.push([x, y + between(random, -4, 4)])
  let [fringe, moss] = ['', '']
  for (let x = left; x < right; ) {
    // Thinner on the ground far to the sides, which only a very wide window shows.
    x += x < -150 || x > width + 150 ? between(random, 46, 90) : between(random, 18, 34)
    fringe += tuft(random, [x, y + between(random, 4, 10)], between(random, 12, 25))
  }
  for (let count = 0; count < width / 34; count += 1) {
    const at: Point = [between(random, -200, width + 200), y + between(random, 16, 300)]
    const reach = between(random, 7, 24)
    moss += closedPath(blob(random, at, reach, reach * 0.36, 8, 0.24))
  }
  const shadows = posts.map((x) => {
    const foot = y + 26
    return straightPath([
      [x - POST_HALF, foot], [x + POST_HALF, foot - 6], [x + 400, foot + 400], [x + 320, foot + 410],
    ])
  })
  // The whole shelf throws a loose, leafy shade on the stones.
  const shade = Array.from({ length: Math.round(width / 60) }, (_, index) => {
    const at: Point = [((index + 0.5) / (width / 60)) * width + 40, y + between(random, 40, 74)]
    return closedPath(blob(random, at, between(random, 44, 84), between(random, 16, 30), 10, 0.2))
  })
  return (
    <>
      <path d={straightPath([...edge, [right, y + 700], [left, y + 700]])} fill={floor.base} />
      <path d={fringe} fill={floor.shade} />
      <path d={stones.edge} fill={floor.shade} />
      <path d={stones.base} fill={flag.base} />
      <path d={stones.light} fill={flag.light} />
      <path d={stones.pale} fill={flag.pale} />
      <path d={moss} fill={floor.light} opacity={0.75} />
      <path d={shade.join('')} fill={lavender.shade} opacity={0.2} />
      <path d={shadows.join('')} fill={lavender.shade} opacity={0.18} />
    </>
  )
}

/** Stone feet under the posts, with a little green around them. */
export function Footings({ layout, y }: { layout: PlotLayout; y: number }) {
  const { width } = rowsOf(layout)
  const random = seededRandom(width + 53)
  const stone = { shade: '', face: '', top: '' }
  let [under, base, light, lit] = ['', '', '', '']
  for (const x of FRAMES[layout].posts) {
    const foot = y + 34
    const block = (corners: readonly Point[]) =>
      closedPath(corners.map(([dx, dy]): Point => [x + dx, foot + dy]))
    stone.shade += block([[-31, -22], [30, -23], [34, 8], [4, 12], [-33, 9]])
    stone.face += block([[-30, -23], [18, -24], [20, 5], [-2, 7], [-32, 6]])
    stone.top += block([[-28, -24], [0, -28], [28, -25], [27, -17], [0, -15], [-28, -17]])
    for (const [dx, reach, count] of [[-44, 32, 17], [40, 24, 12]] as const) {
      const leaves = bunch(random, [x + dx, foot - 4], [reach, 13], count, 21)
      under += leaves.under
      base += leaves.base
      light += leaves.light
      lit += leaves.lit
    }
  }
  return (
    <>
      <path d={stone.shade} fill={flag.shade} />
      <path d={stone.face} fill={flag.base} />
      <path d={stone.top} fill={flag.pale} />
      <path d={under} fill={TONES.leaf.deep} />
      <path d={base} fill={TONES.leaf.shade} />
      <path d={light} fill={TONES.leaf.base} />
      <path d={lit} fill={TONES.leaf.light} />
    </>
  )
}
