import type { ZoneLayouts } from './types.ts'

/**
 * Planted the way orchards are, with every row standing in the gaps of the one behind it, so
 * that trees can be large without hiding each other. The rings of bare earth in
 * components/zones/orchard follow these places by themselves.
 */
export const ORCHARD_LAYOUTS: ZoneLayouts = {
  wide: {
    width: 1600,
    height: 1000,
    slots: [
      [136, 426], [518, 446], [902, 420], [1284, 440],
      [322, 678], [708, 692], [1094, 674], [1470, 690],
      [132, 936], [510, 926], [900, 942], [1284, 928],
    ],
    plantWidth: { back: 208, front: 246 },
    band: {
      height: 360,
      slots: [[142, 276], [404, 318], [668, 284], [932, 320], [1196, 278], [1458, 314]],
    },
  },
  tall: {
    width: 900,
    height: 1600,
    slots: [
      [128, 392], [552, 402], [344, 622], [772, 632], [126, 856], [560, 848],
      [340, 1082], [774, 1090], [130, 1312], [556, 1304], [346, 1538], [772, 1544],
    ],
    plantWidth: { back: 212, front: 236 },
    band: {
      height: 660,
      slots: [[148, 252], [450, 312], [752, 262], [148, 582], [450, 642], [752, 592]],
    },
  },
}
