import { TONES } from '../../ground/palette.ts'
import { closedPath, cutEllipse } from '../geometry.ts'

const { stone, water } = TONES

/**
 * A flat stone just above the water, so any pot can stand in the pond. It is cut like the stones
 * of the garden path and has no contour line: it belongs to the pond, not to the pot.
 */
export function SteppingStone() {
  return (
    <>
      <path d={cutEllipse(103, 235, 92, 21, 74, 0.025)} fill={water.pale} opacity="0.32" />
      <path d={cutEllipse(103, 235.5, 86, 18.5, 75, 0.025)} fill={water.deep} opacity="0.55" />
      <path
        d={closedPath([
          [25, 231],
          [40, 223],
          [100, 224],
          [160, 222],
          [176, 231],
          [172, 240],
          [146, 247],
          [100, 249.5],
          [54, 247.5],
          [29, 240],
        ])}
        fill={stone.deep}
      />
      <path
        d={closedPath([
          [24, 230],
          [38, 221],
          [70, 216],
          [104, 217],
          [140, 215.5],
          [166, 221],
          [176, 230],
          [164, 238.5],
          [134, 242.5],
          [96, 243.5],
          [58, 242],
          [33, 238],
        ])}
        fill={stone.base}
      />
      <path
        d={closedPath([
          [29, 229.5],
          [42, 221.5],
          [74, 217.5],
          [112, 218.5],
          [98, 224],
          [66, 227],
          [58, 234],
          [40, 236],
        ])}
        fill={stone.light}
      />
      <path
        d={
          cutEllipse(156, 230, 9, 3.2, 76, 0.16) +
          cutEllipse(144, 236.5, 5, 1.8, 77, 0.16) +
          cutEllipse(46, 237, 4, 1.4, 78, 0.16)
        }
        fill={stone.shade}
        opacity="0.6"
      />
    </>
  )
}
