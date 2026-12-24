import { PLUMBING, RACK } from '../../../lib/layouts/hydroponics.ts'
import { between, seededRandom, straightPath } from '../../ground/shapes.ts'
import type { Point, Random } from '../../ground/shapes.ts'
import { board, grain, upright } from '../timber.ts'
import { FLOOR, RAIL, rowsOf, SHELF } from './frame.ts'
import type { Run } from './frame.ts'
import { KITCHEN_TONES } from './tones.ts'

const { wood, shade, copper, glass, water, clay, cream } = KITCHEN_TONES
const POST = { inset: 11, half: 9 }
/** Where the lid of a reservoir is, measured from the feet of the jars. */
const LID = -98

/** What the shelves and posts keep the light from. */
function Shadows({ layout, seed, top, bottom, rows, ends }: Run) {
  const { width } = rowsOf(layout)
  const random = seededRandom(seed * 19 + 4)
  const foot = ends ? (rows.at(-1) ?? 0) + FLOOR : bottom
  const under = rows.map((row) =>
    straightPath([
      [18, row + 20], [width + 6, row + 20], [width + 16, row + 46], [width * 0.7, row + 48 + between(random, -3, 3)],
      [width * 0.4, row + 46 + between(random, -3, 3)], [30, row + 48],
    ]),
  )
  const beside = [POST.inset, width - POST.inset].map((x) =>
    `M${x} ${top}H${x + 21}V${foot}H${x}Z`,
  )
  return <path d={under.join('') + beside.join('')} fill={shade} opacity={0.24} />
}

function Boards({ layout, seed, top, bottom, rows, ends }: Run) {
  const { width } = rowsOf(layout)
  const random = seededRandom(seed * 29 + 8)
  const foot = ends ? (rows.at(-1) ?? 0) + FLOOR + 22 : bottom
  const posts = [POST.inset, width - POST.inset].map((x) => ({
    shade: upright(random, { left: x - POST.half, right: x + POST.half, top, bottom: foot }, 0.9),
    face: upright(random, { left: x - POST.half, right: x + POST.half - 5, top, bottom: foot }, 0.9),
  }))
  const [left, right] = [-6, width + 6]
  const inside = { left: 10, right: width - 10 }
  const shelves = rows.map((row) => {
    const [back, edge, under] = [row + SHELF.back, row + SHELF.edge, row + SHELF.bottom]
    return {
      top: board(random, { left: left + 6, right: right - 6, top: back, bottom: edge + 3 }, 1),
      edge: board(random, { left, right, top: edge, bottom: under }, 1.1),
      lip: board(random, { left: left + 1, right: right - 1, top: edge - 1, bottom: edge + 3 }, 0.7),
      under: board(random, { left: left + 1, right: right + 1, top: under - 5, bottom: under + 2 }, 0.9),
      veins:
        grain(random, { ...inside, top: back + 6, bottom: edge - 4 }, width / 60, 80) +
        grain(random, { ...inside, top: edge + 7, bottom: under - 6 }, width / 70, 90),
    }
  })
  const all = (key: keyof (typeof shelves)[number]) => shelves.map((shelf) => shelf[key]).join('')
  return (
    <>
      <path d={posts.map((post) => post.shade).join('')} fill={wood.shade} />
      <path d={posts.map((post) => post.face).join('')} fill={wood.light} />
      <path d={all('under')} fill={wood.deep} />
      <path d={all('top')} fill={wood.pale} />
      <path d={all('edge')} fill={wood.base} />
      <path d={all('lip')} fill={wood.pale} />
      <path d={all('veins')} fill={wood.shade} opacity={0.45} />
    </>
  )
}

const tenth = (value: number) => Math.round(value * 10) / 10

/** Goes on along a line of points, rounding every corner. */
function softly(points: readonly Point[]): string {
  return points
    .slice(0, -1)
    .map(([x, y], index) => {
      const [nextX, nextY] = points[index + 1] ?? [x, y]
      return `Q${tenth(x)} ${tenth(y)} ${tenth((x + nextX) / 2)} ${tenth((y + nextY) / 2)}`
    })
    .join('')
}

/** A loose line of clay pebbles on the floor of a trough. */
function pebbles(random: Random, left: number, right: number, y: number) {
  const tones = { light: '', base: '' }
  for (let x = left + 6; x < right - 6; x += between(random, 6, 13)) {
    const [across, down] = [tenth(between(random, 3, 5.2)), tenth(between(random, 2.2, 3.4))]
    const lift = random() < 0.24 ? 4.6 : 0
    tones[random() < 0.5 ? 'light' : 'base'] +=
      `M${Math.round(x)} ${tenth(y - lift)}a${across} ${down} 0 1 0 ${across * 2} 0a${across} ${down} 0 1 0 ${-across * 2} 0Z`
  }
  return tones
}

/** Long glass troughs along the back of each shelf, with a faint glow on the wall behind them. */
function Troughs({ layout, seed, rows }: Run) {
  const random = seededRandom(seed * 31 + 6)
  const { trough } = RACK
  const parts = rows.flatMap((row) =>
    PLUMBING[layout].troughs.map(([left, right]) => {
      const [line, bed] = [row + trough.top, row + trough.bottom]
      const deeps: Point[] = []
      for (let x = right; x >= left; x -= 60) deeps.push([x, line + 14 + between(random, -3, 4)])
      const middle = (left + right) / 2
      let glints = ''
      for (let x = left + between(random, 14, 60); x < right - 40; x += between(random, 120, 230)) {
        const wide = between(random, 8, 20)
        glints += straightPath([[x + 9, line - 8], [x + 9 + wide, line - 8], [x + wide, bed], [x, bed]])
      }
      return {
        glow:
          `M${left - 16} ${bed}V${line - 10}Q${left + 20} ${line - 44} ${middle} ${line - 46 + between(random, -4, 4)}` +
          `Q${right - 20} ${line - 46} ${right + 16} ${line - 10}V${bed}Z`,
        body: board(random, { left: left - 4, right: right + 4, top: line - 10, bottom: bed + 4 }, 0.5),
        water: straightPath([[left, line], [right, line], [right, bed], [left, bed]]),
        light: `M${left} ${line}H${right}V${line + 14}${softly(deeps)}L${left} ${line + 14}Z`,
        surface: board(random, { left, right, top: line - 1.5, bottom: line + 2 }, 0.5),
        rim: board(random, { left: left - 6, right: right + 6, top: line - 14, bottom: line - 9 }, 0.6),
        base: board(random, { left: left - 6, right: right + 6, top: bed + 1, bottom: bed + 6 }, 0.6),
        glints,
        stones: pebbles(random, left, right, bed - 2.5),
      }
    }),
  )
  const all = (key: Exclude<keyof (typeof parts)[number], 'stones'>) =>
    parts.map((part) => part[key]).join('')
  return (
    <>
      <path d={all('glow')} fill={water.glow} opacity={0.5} />
      <path d={all('body')} fill={glass.light} opacity={0.8} />
      <path d={all('water')} fill={water.base} />
      <path d={all('light')} fill={water.light} />
      <path d={parts.map(({ stones }) => stones.base).join('')} fill={clay.base} opacity={0.8} />
      <path d={parts.map(({ stones }) => stones.light).join('')} fill={clay.light} />
      <path d={all('surface')} fill={water.pale} />
      <path d={all('glints')} fill={glass.pale} opacity={0.34} />
      <path d={all('base')} fill={glass.edge} />
      <path d={all('rim')} fill={glass.pale} />
    </>
  )
}

const box = (left: number, top: number, right: number, bottom: number) =>
  `M${left} ${top}H${right}V${bottom}H${left}Z`

/** The glass pipe that climbs from shelf to shelf, and the copper that holds it together. */
function Pipes({ layout, top, bottom, rows, ends }: Run) {
  const { pipeX } = PLUMBING[layout]
  const [last, first] = [rows.at(-1) ?? 0, rows[0] ?? 0]
  // In the scene it branches off the rail, in a band it comes down from the strip above.
  const from = Math.max(top, first + RAIL)
  // Where the rack ends the pipe goes on down into the big bottle on the floor.
  const foot = ends ? last + RACK.pipe.bottom : bottom
  const { half } = RACK.pipe
  const collars = rows.flatMap((row) => [
    box(pipeX - 13, row + SHELF.bottom, pipeX + 13, row + SHELF.bottom + 9),
    box(pipeX - 12, row + LID - 12, pipeX + 12, row + LID),
  ])
  const clips = rows.map((row) => box(pipeX - 15, row + 112, pipeX + 15, row + 118)).slice(0, ends ? -1 : undefined)
  return (
    <>
      <path d={box(pipeX + 6, from, pipeX + 19, ends ? last + 70 : foot)} fill={shade} opacity={0.2} />
      <path d={box(pipeX - half - 2.5, from, pipeX + half + 2.5, foot)} fill={glass.edge} />
      <path d={box(pipeX - half, from, pipeX + half, foot)} fill={water.light} />
      <path d={box(pipeX - half + 1.5, from, pipeX - half + 4.5, foot)} fill={glass.pale} opacity={0.8} />
      <path d={box(pipeX + half - 4, from, pipeX + half, foot)} fill={water.shade} opacity={0.6} />
      <path d={collars.join('') + clips.join('')} fill={copper.base} />
      <path
        d={rows
          .flatMap((row) => [
            box(pipeX - 13, row + SHELF.bottom, pipeX - 3, row + SHELF.bottom + 4),
            box(pipeX - 12, row + LID - 12, pipeX - 3, row + LID - 7),
          ])
          .join('')}
        fill={copper.pale}
      />
    </>
  )
}

/** The glass drums the pipe runs through, one on every shelf, feeding the troughs beside it. */
function Reservoirs({ layout, rows }: Run) {
  const { pipeX, troughs } = PLUMBING[layout]
  const { reservoir } = RACK
  const [left, right] = [pipeX - reservoir.half, pipeX + reservoir.half]
  const each = (draw: (row: number) => string) => rows.map(draw).join('')
  const joints = troughs.map(([from, to]) =>
    to < pipeX ? ([to + 2, left - 2] as const) : ([right + 2, from - 2] as const),
  )
  return (
    <>
      <path d={each((row) => `M${left - 6} ${row - 3}Q${pipeX + 12} ${row + 9} ${right + 26} ${row - 1}L${right + 10} ${row - 14}H${left}Z`)} fill={shade} opacity={0.3} />
      <path d={each((row) => joints.map(([from, to]) => box(from - 3, row - 37, to + 3, row - 27)).join(''))} fill={copper.base} />
      <path d={each((row) => joints.map(([from, to]) => box(from - 3, row - 37, to + 3, row - 34)).join(''))} fill={copper.pale} />
      <path d={each((row) => `M${left - 4} ${row + LID + 6}Q${pipeX} ${row + LID} ${right + 4} ${row + LID + 6}L${right + 4} ${row - 5}Q${pipeX} ${row + 3} ${left - 4} ${row - 5}Z`)} fill={glass.light} />
      <path d={each((row) => `M${left} ${row + reservoir.top}Q${pipeX} ${row + reservoir.top + 7} ${right} ${row + reservoir.top}V${row - 7}Q${pipeX} ${row} ${left} ${row - 7}Z`)} fill={water.base} />
      <path d={each((row) => `M${left} ${row + reservoir.top + 2}Q${pipeX} ${row + reservoir.top + 9} ${right} ${row + reservoir.top + 2}V${row - 42}Q${pipeX + 6} ${row - 34} ${left} ${row - 47}Z`)} fill={water.light} />
      <path d={each((row) => `M${left} ${row + reservoir.top}Q${pipeX} ${row + reservoir.top - 6} ${right} ${row + reservoir.top}Q${pipeX} ${row + reservoir.top + 7} ${left} ${row + reservoir.top}Z`)} fill={water.pale} />
      <path d={each((row) => `M${right - 9} ${row + LID + 10}L${right + 4} ${row + LID + 7}V${row - 5}L${right - 7} ${row - 3}Z`)} fill={glass.edge} opacity={0.55} />
      <path d={each((row) => `M${left + 3} ${row + LID + 12}h8v72q-4 5 -8 3Z`)} fill={glass.pale} opacity={0.75} />
      <path d={each((row) => `M${left - 7} ${row + LID}Q${pipeX} ${row + LID - 6} ${right + 7} ${row + LID}V${row + LID + 9}Q${pipeX} ${row + LID + 15} ${left - 7} ${row + LID + 9}Z`)} fill={wood.shade} />
      <path d={each((row) => `M${left - 7} ${row + LID}Q${pipeX} ${row + LID - 6} ${right + 7} ${row + LID}Q${pipeX} ${row + LID + 7} ${left - 7} ${row + LID}Z`)} fill={wood.pale} />
    </>
  )
}

/** The copper rail along the top of the wall. */
export function Rail({ layout }: { layout: Run['layout'] }) {
  const { width, rows } = rowsOf(layout)
  const y = (rows[0] ?? 0) + RAIL
  const { pipeX } = PLUMBING[layout]
  const [left, right] = [layout === 'wide' ? 170 : 96, width - (layout === 'wide' ? 170 : 96)]
  const mounts = layout === 'wide' ? [left + 40, 540, 1060, right - 40] : [left + 30, right - 30]
  return (
    <>
      <path d={box(left + 6, y + 12, right + 10, y + 19) + mounts.map((x) => box(x + 2, y - 10, x + 16, y + 24)).join('')} fill={shade} opacity={0.2} />
      <path d={mounts.map((x) => box(x - 8, y - 14, x + 8, y + 14)).join('')} fill={cream.shade} />
      <path d={mounts.map((x) => box(x - 8, y - 14, x + 3, y + 12)).join('')} fill={cream.pale} />
      <path d={box(left, y - 5, right, y + 5) + box(pipeX - 12, y - 10, pipeX + 12, y + 16)} fill={copper.base} />
      <path d={box(left - 5, y - 8, left + 7, y + 8) + box(right - 7, y - 8, right + 5, y + 8)} fill={copper.shade} />
      <path d={box(left + 7, y - 5, right - 7, y - 1) + box(pipeX - 12, y - 10, pipeX - 3, y + 16)} fill={copper.pale} />
    </>
  )
}

/** Shelves, water and pipes, back to front. */
export function Rack(run: Run) {
  return (
    <>
      <Shadows {...run} />
      <Pipes {...run} />
      <Boards {...run} />
      <Troughs {...run} />
      <Reservoirs {...run} />
    </>
  )
}
