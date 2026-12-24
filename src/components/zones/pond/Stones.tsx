import { TONES } from '../../ground/palette.ts'
import { blob, closedPath, seededRandom, shifted } from '../../ground/shapes.ts'
import type { Point } from '../../ground/shapes.ts'

/** A flat stone: its middle and half its width. */
export type PlacedStone = readonly [at: Point, across: number]

/** Stones set down one by one, as opposed to the ring in Edging. */
export function Stones({ stones, seed }: { stones: readonly PlacedStone[]; seed: number }) {
  const random = seededRandom(seed)
  const shapes = stones.map(([[x, y], across]) => ({
    top: blob(random, [x, y], across, across * 0.55, 9, 0.09),
    face: blob(random, [x - across * 0.15, y - across * 0.1], across * 0.66, across * 0.3, 8, 0.15),
  }))
  const all = (draw: (shape: (typeof shapes)[number]) => string) => shapes.map(draw).join('')
  return (
    <>
      <path d={all(({ top }) => closedPath(shifted(top, 4, 13)))} fill={TONES.shadow} opacity={0.2} />
      <path d={all(({ top }) => closedPath(shifted(top, 0.5, 7)))} fill={TONES.stone.deep} />
      <path d={all(({ top }) => closedPath(top))} fill={TONES.stone.base} />
      <path d={all(({ face }) => closedPath(face))} fill={TONES.stone.pale} opacity={0.6} />
    </>
  )
}
