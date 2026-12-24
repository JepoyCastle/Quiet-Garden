import type { PlotLayout } from '../../../lib/layouts/index.ts'
import { between, closedPath, seededRandom, straightPath } from '../../ground/shapes.ts'
import type { Point, Random } from '../../ground/shapes.ts'
import { board } from '../timber.ts'
import { RAIL, rowsOf, tileSize } from './frame.ts'
import { KITCHEN_TONES } from './tones.ts'

const { plaster, tile, sunlight, wood } = KITCHEN_TONES
const SPILL = 900

/** A sprig brushed onto a tile here and there. */
function sprig([x, y]: Point, size: number, flip: number): string {
  const s = size * 0.0125
  const n = (value: number) => Math.round(value * s * 10) / 10
  const leaf = (dx: number, dy: number, lx: number, ly: number) =>
    `M${Math.round(x + dx * s * flip)} ${Math.round(y + dy * s)}` +
    `q${n(lx * 0.1 * flip)} ${n(ly * 0.8)} ${n(lx * flip)} ${n(ly)}q${n(-lx * 0.1 * flip)} ${n(-ly * 0.9)} ${n(-lx * flip)} ${n(-ly)}Z`
  return (
    `M${Math.round(x - 1)} ${Math.round(y + 24 * s)}q${n(4 * flip)} ${n(-22)} 0 ${n(-40)}h2q${n(4 * flip)} ${n(20)} 0 ${n(40)}Z` +
    leaf(0, 12, 17, -10) + leaf(0, 6, -16, -11) + leaf(1, -4, 14, -11) + leaf(0, -10, -12, -11) + leaf(0, -16, 3, -15)
  )
}

/** Tiles laid by hand: no two quite the same tone, none perfectly straight. */
function tiles(random: Random, { layout, top, bottom }: { layout: PlotLayout; top: number; bottom: number }) {
  const { width } = rowsOf(layout)
  const size = tileSize(layout)
  const laid = { pale: '', base: '', shade: '', motif: '' }
  const first = width / 2 - Math.ceil((width / 2 + SPILL) / size) * size
  for (let y = top; y < bottom - 1; y += size) {
    for (let x = first; x < width + SPILL; x += size) {
      const inset = () => between(random, 0.7, 2.2)
      const corners: Point[] = [
        [x + inset(), y + inset()], [x + size - inset(), y + inset()],
        [x + size - inset(), y + size - inset()], [x + inset(), y + size - inset()],
      ]
      const tone = random() < 0.34 ? 'pale' : random() < 0.72 ? 'base' : 'shade'
      laid[tone] += straightPath(corners)
      if (random() < 0.05) laid.motif += sprig([x + size / 2, y + size / 2], size, random() < 0.5 ? 1 : -1)
    }
  }
  return (
    <>
      <rect x={-SPILL} y={top - 1} width={width + SPILL * 2} height={bottom - top + 2} fill={tile.gap} />
      <path d={laid.shade} fill={tile.shade} />
      <path d={laid.base} fill={tile.base} />
      <path d={laid.pale} fill={tile.pale} />
      <path d={laid.motif} fill={tile.motif} opacity={0.8} />
    </>
  )
}

/** Morning sun through a window we do not see, slanting down over the tiles. */
function windowLight(left: number, top: number, pane: Point, columns: number, lines: number): string {
  let d = ''
  for (let column = 0; column < columns; column += 1) {
    for (let line = 0; line < lines; line += 1) {
      const y = top + line * (pane[1] + 14)
      const x = left + column * (pane[0] + 14)
      const slant = (at: number) => (at - top) * 0.62
      d += straightPath([
        [x + slant(y), y], [x + pane[0] + slant(y), y + 5],
        [x + pane[0] + slant(y + pane[1]), y + pane[1] + 5], [x + slant(y + pane[1]), y + pane[1]],
      ])
    }
  }
  return d
}

/** Plaster above, tiles below. */
export function Wall({ layout }: { layout: PlotLayout }) {
  const { width, height, rows } = rowsOf(layout)
  const size = tileSize(layout)
  const random = seededRandom(width + 13)
  const top = height - Math.ceil((height - (rows[0] ?? 0) - RAIL + 40) / size) * size
  const [left, right] = [-SPILL, width + SPILL]
  const brushed = Array.from({ length: 14 }, (): string => {
    const [x, y] = [between(random, left, right), between(random, -300, top - 40)]
    const long = between(random, 160, 420)
    return closedPath([
      [x, y], [x + long * 0.5, y - between(random, 6, 16)], [x + long, y - 4],
      [x + long * 0.94, y + 14], [x + long * 0.4, y + between(random, 14, 30)],
    ])
  })
  const light =
    layout === 'wide'
      ? windowLight(110, top + 42, [150, 226], 3, 3)
      : windowLight(-40, top + 40, [170, 260], 3, 4)
  return (
    <>
      <rect x={left} y={-700} width={right - left} height={top + 720} fill={plaster.base} />
      <path d={brushed.join('')} fill={plaster.pale} opacity={0.7} />
      {tiles(random, { layout, top, bottom: height + 5 * size })}
      <path d={light} fill={sunlight} opacity={0.55} />
      <path d={board(random, { left, right, top: top - 1, bottom: top + 6 }, 0.8, 220)} fill={wood.shade} opacity={0.35} />
      <path d={board(random, { left, right, top: top - 9, bottom: top + 1 }, 0.9, 220)} fill={wood.light} />
    </>
  )
}

/** The same tiles, one strip further down. */
export function WallStrip({ layout, index }: { layout: PlotLayout; index: number }) {
  const { width, bandHeight } = rowsOf(layout)
  return tiles(seededRandom(width + 37 * index + 21), { layout, top: 0, bottom: bandHeight })
}
