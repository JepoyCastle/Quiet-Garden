import type { Shrub } from './compositions.ts'
import { TONES } from './palette.ts'
import { between, blob, closedPath, seededRandom } from './shapes.ts'
import type { Point } from './shapes.ts'

/** Overlapping crowns, each cut from darker to lighter paper towards the light at top left. */
export function drawShrub({ at: [x, y], size, seed }: Shrub) {
  const random = seededRandom(seed * 7919)
  // Bigger shrubs get more, relatively smaller crowns, stacked in rows from the ground up.
  const rows = size > 100 ? [6, 5, 4, 2] : size > 40 ? [4, 3, 2] : [3, 2]
  const crowns = rows.flatMap((count, row) => {
    const up = row / (rows.length - 1)
    const spread = 0.66 - up * 0.34
    return Array.from({ length: count }, (_, index) => {
      const along = count === 1 ? 0 : (index / (count - 1)) * 2 - 1
      return {
        centre: [
          x + along * size * spread + between(random, -0.07, 0.07) * size,
          y - size * (0.36 + up * 0.62 - along * along * 0.05) + between(random, -0.06, 0.06) * size,
        ] as Point,
        radius: size * between(random, 0.86, 1.12) * (rows.length === 4 ? 0.3 : rows.length === 3 ? 0.37 : 0.46),
      }
    })
  })
  const layer = (scale: number, drift: number, corners: number) =>
    crowns
      .map(({ centre, radius }) => {
        const middle: Point = [centre[0] - drift * size, centre[1] - drift * size * 0.9]
        return closedPath(blob(random, middle, radius * scale, radius * scale * 0.86, corners, 0.09))
      })
      .join('')
  const flecks = (count: number, dx: number, dy: number) =>
    Array.from({ length: count }, () => {
      const crown = crowns[Math.floor(random() * crowns.length)]
      if (!crown) return ''
      const angle = random() * Math.PI * 2
      const reach = Math.sqrt(random()) * crown.radius * 0.72
      const spot: Point = [
        crown.centre[0] + Math.cos(angle) * reach + dx * size,
        crown.centre[1] + Math.sin(angle) * reach * 0.8 + dy * size,
      ]
      const leaf = Math.min(6, size * 0.05) * between(random, 0.7, 1.2)
      return closedPath(blob(random, spot, leaf, leaf * 0.6, 5, 0.2))
    }).join('')
  const shadow = (scale: number) =>
    closedPath(blob(random, [x + size * 0.2, y - size * 0.04], size * 1.12 * scale, size * 0.38 * scale, 14, 0.05))
  return {
    shadow: shadow(1),
    penumbra: shadow(1.14),
    skirt: crowns
      .slice(0, rows[0])
      .map(({ centre, radius }) =>
        closedPath(blob(random, [centre[0], centre[1] + radius * 0.34], radius, radius * 0.74, 12, 0.08)),
      )
      .join(''),
    deep: layer(1.08, 0, 15),
    base: layer(0.92, 0.06, 13),
    light: layer(0.66, 0.15, 11),
    pale: layer(0.36, 0.23, 9),
    paleFlecks: flecks(Math.round(size * 0.3), -0.08, -0.1),
    deepFlecks: flecks(Math.round(size * 0.24), 0.08, 0.1),
  }
}

/** Shrubs and tree crowns, back to front. */
export function Shrubbery({ shrubs }: { shrubs: Shrub[] }) {
  const ordered = [...shrubs].sort((a, b) => a.at[1] - b.at[1])
  return ordered.map((shrub) => {
    const tones = shrub.sage ? TONES.sage : TONES.leaf
    const drawing = drawShrub(shrub)
    return (
      <g key={shrub.seed}>
        <path d={drawing.penumbra} fill={TONES.shadow} opacity={0.07} />
        <path d={drawing.shadow} fill={TONES.shadow} opacity={0.14} />
        <path d={drawing.skirt} fill={tones.deep} />
        <path d={drawing.deep} fill={tones.shade} />
        <path d={drawing.base} fill={tones.base} />
        <path d={drawing.deepFlecks} fill={tones.shade} opacity={0.7} />
        <path d={drawing.light} fill={tones.light} />
        <path d={drawing.pale} fill={tones.pale} opacity={0.8} />
        <path d={drawing.paleFlecks} fill={tones.pale} />
      </g>
    )
  })
}
