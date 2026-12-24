import { between, seededRandom, straightPath } from '../../ground/shapes.ts'
import type { PlotLayout } from '../../../lib/layouts/index.ts'
import { BEAM, FRAMES, rowsOf } from './frame.ts'
import { hook } from './Shelves.tsx'
import { board, grain } from '../timber.ts'
import { PERGOLA_TONES } from './tones.ts'

const { wood, iron, lavender } = PERGOLA_TONES
const OVERHANG = 118

/** The beam everything hangs from, and the ends of the rafters that lie across it. */
export function Beam({ layout }: { layout: PlotLayout }) {
  const { width, rows, columns } = rowsOf(layout)
  const random = seededRandom(width + 61)
  const row = rows[0] ?? 0
  const [top, bottom] = [row + BEAM.top, row + BEAM.bottom]
  const [left, right] = [-OVERHANG, width + OVERHANG]
  const gap = (width + OVERHANG * 2 - 60) / (layout === 'wide' ? 14 : 8)
  // Lower in the tall layout, where the title is close above.
  const height = layout === 'wide' ? 46 : 34
  const rafters = { shade: '', face: '', light: '' }
  for (let x = left + 30; x < right; x += gap) {
    const lean = between(random, -1.5, 1.5)
    const at = { left: x - 12 + lean, right: x + 12 + lean, top: top - height, bottom: top + 7 }
    rafters.shade += board(random, at, 1)
    rafters.face += board(random, { ...at, right: at.right - 6 }, 1)
    rafters.light += board(random, { ...at, top: at.top, bottom: at.top + 6 }, 0.8)
  }
  // Its ends are sawn at a slant and rounded off below, as on old pergolas.
  const body = straightPath([
    [left, top], [width / 2, top + 1.5], [right, top], [right - 2, top + 13], [right - 26, bottom - 2],
    [width / 2, bottom + 1], [left + 26, bottom - 2], [left + 2, top + 13],
  ])
  const purlin = { left: left - 24, right: right + 24, top: top - height - 16, bottom: top - height + 2 }
  const face = { left: left + 34, right: right - 34, top: top + 11, bottom: bottom - 9 }
  const shade = FRAMES[layout].planks.map(([from, to]) =>
    board(random, { left: from - 8, right: to + 8, top: bottom - 2, bottom: bottom + 15 }, 3, 70),
  )
  return (
    <>
      <path d={shade.join('')} fill={lavender.shade} opacity={0.28} />
      <path d={board(random, { ...purlin, top: purlin.bottom - 6, bottom: purlin.bottom + 2 }, 1)} fill={wood.shade} />
      <path d={board(random, purlin, 1.2)} fill={wood.light} />
      <path d={rafters.shade} fill={wood.shade} />
      <path d={rafters.face} fill={wood.base} />
      <path d={rafters.light} fill={wood.pale} />
      <path d={columns.map((x) => hook(x, bottom)).join('')} fill="none" stroke={iron} strokeWidth={3} strokeLinecap="round" />
      <path d={body} fill={wood.shade} />
      <path d={board(random, { left: left + 6, right: right - 6, top: top + 1, bottom: bottom - 8 }, 1)} fill={wood.base} />
      <path d={board(random, { left: left + 2, right: right - 2, top, bottom: top + 6 }, 0.9)} fill={wood.pale} />
      <path d={grain(random, face, layout === 'wide' ? 34 : 20, 90)} fill={wood.shade} opacity={0.55} />
    </>
  )
}
