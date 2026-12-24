import type { ZoneLayouts } from './types.ts'

/**
 * Placed by hand to sit in the soil beds drawn in components/ground/compositions.ts; move one
 * and the bed under it has to follow. The water is the little pond on the lawn.
 * The beds of a band are drawn around its slots; the gaps between them are where the path goes.
 * Slots in one column are at least 240 apart, so that a full-grown tree does not hide the name of
 * whoever planted behind it.
 */
export const LAWN_LAYOUTS: ZoneLayouts = {
  wide: {
    width: 1600,
    height: 1000,
    slots: [
      [147.2, 474], [350.4, 382], [582.4, 344], [806.4, 356], [1219.2, 362], [1433.6, 450],
      [134.4, 724], [361.6, 630], [598.4, 592], [1004.8, 546], [1257.6, 612], [1478.4, 698],
      [342.4, 878], [579.2, 838], [1276.8, 862], [131.2, 970], [1052.8, 962], [1481.6, 946],
    ],
    plantWidth: { back: 174, front: 196 },
    water: [
      {
        kind: 'open',
        outline: [
          [812, 700], [832, 660], [890, 638], [966, 644], [1032, 632], [1090, 656],
          [1114, 702], [1096, 746], [1040, 772], [970, 766], [904, 778], [838, 750],
        ],
      },
    ],
    band: {
      height: 300,
      slots: [[128, 250], [368, 268], [606, 246], [1012, 262], [1250, 246], [1478, 264]],
    },
  },
  tall: {
    width: 900,
    height: 1600,
    slots: [
      [124.2, 484], [345.6, 372], [770.4, 402], [318.6, 616], [563.4, 572.8], [772.2, 649.6],
      [124.2, 730], [329.4, 860], [124.2, 979], [342, 1126.4], [561.6, 1058], [774, 1084],
      [124.2, 1227], [563.4, 1303], [774, 1326], [246.6, 1504], [561.6, 1548], [774, 1568],
    ],
    plantWidth: { back: 178, front: 186 },
    water: [
      {
        kind: 'open',
        outline: [
          [517, 806.1], [536.6, 766.9], [593.4, 745.4], [667.9, 751.2], [732.6, 739.5], [789.4, 763],
          [813, 808.1], [795.3, 851.2], [740.4, 876.7], [671.8, 870.8], [607.2, 882.6], [542.5, 855.1],
        ],
      },
    ],
    band: {
      height: 540,
      slots: [[116, 236], [330, 242], [784, 238], [116, 506], [570, 510], [784, 504]],
    },
  },
}
