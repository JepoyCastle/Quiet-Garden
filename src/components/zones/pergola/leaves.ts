import { between, walk } from '../../ground/shapes.ts'
import type { Point, Random } from '../../ground/shapes.ts'

const round = (value: number) => Math.round(value * 10) / 10

/** A heart-shaped climber's leaf that hangs from `at` and points towards `angle` (0 is right). */
export function heartLeaf([x, y]: Point, angle: number, size: number, breadth = 0.62): string {
  const [cos, sin] = [Math.cos(angle) * size, Math.sin(angle) * size]
  const on = (along: number, across: number) =>
    `${round(x + cos * along - sin * across)} ${round(y + sin * along + cos * across)}`
  return (
    `M${on(0, 0)}C${on(-0.22, breadth * 0.7)} ${on(0.3, breadth * 1.15)} ${on(1, 0)}` +
    `C${on(0.3, -breadth * 1.15)} ${on(-0.22, -breadth * 0.7)} ${on(0, 0)}Z`
  )
}

/** The upper half of the same leaf, where it catches the light. */
function litHalf([x, y]: Point, angle: number, size: number): string {
  const [cos, sin] = [Math.cos(angle) * size, Math.sin(angle) * size]
  // The half that faces up is on one side for leaves pointing right and on the other for left.
  const side = Math.cos(angle) > 0 ? -1 : 1
  const on = (along: number, across: number) =>
    `${round(x + cos * along - sin * across * side)} ${round(y + sin * along + cos * across * side)}`
  return `M${on(0.04, 0.03)}C${on(-0.06, 0.4)} ${on(0.32, 0.6)} ${on(0.92, 0.02)}Q${on(0.45, 0.1)} ${on(0.04, 0.03)}Z`
}

export interface Foliage {
  stem: string
  under: string
  base: string
  light: string
  lit: string
}

export const NO_FOLIAGE: Foliage = { stem: '', under: '', base: '', light: '', lit: '' }

export function together(parts: readonly Foliage[]): Foliage {
  const join = (key: keyof Foliage) => parts.map((part) => part[key]).join('')
  return { stem: join('stem'), under: join('under'), base: join('base'), light: join('light'), lit: join('lit') }
}

/** Loose leaves around a point: dark ones at the back, a few bright ones on top. */
export function bunch(
  random: Random,
  [x, y]: Point,
  reach: Point,
  count: number,
  size: number,
): Foliage {
  const leaves = { ...NO_FOLIAGE }
  for (let index = 0; index < count; index += 1) {
    const turn = random() * Math.PI * 2
    const far = Math.sqrt(random())
    const at: Point = [x + Math.cos(turn) * reach[0] * far, y + Math.sin(turn) * reach[1] * far]
    // They all hang, spreading away from the middle of the bunch.
    const angle = Math.PI / 2 - Math.cos(turn) * far * 1.1 + between(random, -0.45, 0.45)
    const long = size * between(random, 0.75, 1.2)
    const layer = index < count * 0.34 ? 'under' : random() < 0.62 ? 'base' : 'light'
    leaves[layer] += heartLeaf(at, angle, long)
    if (layer !== 'under' && random() < 0.6) leaves.lit += litHalf(at, angle, long)
  }
  return leaves
}

/** A thin climbing stem with leaves to either side. `keep` says where leaves may grow. */
export function climber(
  random: Random,
  line: readonly Point[],
  { size, gap, thick, keep }: { size: number; gap: number; thick: number; keep?: (at: Point) => boolean },
): Foliage {
  const path = walk(line, 14)
  const left = path.map(([x, y]) => `${round(x - thick / 2)} ${round(y)}`)
  const right = path.map(([x, y]) => `${round(x + thick / 2)} ${round(y)}`).reverse()
  const leaves = { ...NO_FOLIAGE, stem: `M${left.join('L')}L${right.join('L')}Z` }
  walk(line, gap).forEach((at, index) => {
    if (keep && !keep(at)) return
    const side = index % 2 ? 1 : -1
    const long = size * between(random, 0.7, 1.2)
    const angle = Math.PI / 2 - side * between(random, 0.35, 1.25)
    const layer = random() < 0.25 ? 'under' : random() < 0.6 ? 'base' : 'light'
    const foot: Point = [at[0] + side * between(random, 0, size * 0.4), at[1]]
    leaves[layer] += heartLeaf(foot, angle, long)
    if (layer !== 'under' && random() < 0.6) leaves.lit += litHalf(foot, angle, long)
  })
  return leaves
}
