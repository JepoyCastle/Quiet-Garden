import { between, straightPath } from '../ground/shapes.ts'
import type { Area, Point, Random } from '../ground/shapes.ts'

const round = (value: number) => Math.round(value * 10) / 10

/** A sawn board whose edges are not quite straight. */
export function board(random: Random, area: Area, wobble = 1.3, step = 95): string {
  const { left, top, right, bottom } = area
  const edge = (from: Point, to: Point) => {
    const pieces = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / step))
    return Array.from({ length: pieces }, (_, piece): Point => [
      from[0] + ((to[0] - from[0]) * piece) / pieces + between(random, -wobble, wobble),
      from[1] + ((to[1] - from[1]) * piece) / pieces + between(random, -wobble, wobble),
    ])
  }
  return straightPath([
    ...edge([left, top], [right, top]),
    ...edge([right, top], [right, bottom]),
    ...edge([right, bottom], [left, bottom]),
    ...edge([left, bottom], [left, top]),
  ])
}

/** An upright that meets the next strip of the scene exactly: only its ends are perfectly true. */
export function upright(random: Random, area: Area, wobble = 1.3): string {
  const { left, top, right, bottom } = area
  const pieces = Math.max(2, Math.round((bottom - top) / 90))
  const side = (x: number) =>
    Array.from({ length: pieces + 1 }, (_, piece): Point => [
      x + (piece === 0 || piece === pieces ? 0 : between(random, -wobble, wobble)),
      top + ((bottom - top) * piece) / pieces,
    ])
  return straightPath([...side(left), ...side(right).reverse()])
}

/** Thin slivers along the length of a board. */
export function grain(random: Random, area: Area, count: number, length: number): string {
  const { left, top, right, bottom } = area
  const lying = right - left > bottom - top
  let d = ''
  for (let index = 0; index < count; index += 1) {
    const long = length * between(random, 0.5, 1.4)
    const thin = between(random, 1, 2.2)
    const bend = between(random, -1.6, 1.6)
    if (lying) {
      const [x, y] = [between(random, left, Math.max(left, right - long)), between(random, top, bottom)]
      d +=
        `M${round(x)} ${round(y)}q${round(long / 2)} ${round(bend - thin)} ${round(long)} 0` +
        `q${round(-long / 2)} ${round(bend + thin)} ${round(-long)} 0Z`
    } else {
      const [x, y] = [between(random, left, right), between(random, top, Math.max(top, bottom - long))]
      d +=
        `M${round(x)} ${round(y)}q${round(bend - thin)} ${round(long / 2)} 0 ${round(long)}` +
        `q${round(bend + thin)} ${round(-long / 2)} 0 ${round(-long)}Z`
    }
  }
  return d
}
