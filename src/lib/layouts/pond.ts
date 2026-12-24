import type { PlotLayout, Point, ZoneLayouts } from './types.ts'

/** The waterline of one drawing, clockwise, starting low on the left. */
export interface Shore {
  /** Up the left bank, along the back and down the right bank. */
  around: readonly Point[]
  /** Along the near bank from right to left, `y` measured up from the bottom of the drawing. */
  front: readonly Point[]
  /** The near bank of the last strip, which has less room for bays. */
  bandFront: readonly Point[]
  /** Where the waterline crosses into the next strip, so that every strip fits every other. */
  left: number
  right: number
}

/** The scene is drawn from these, and so are the outlines below that koi and ripples keep to. */
export const POND_SHORES: Record<PlotLayout, Shore> = {
  wide: {
    around: [
      [70, 742], [60, 660], [78, 588], [136, 528], [158, 462], [132, 388], [168, 322], [250, 284],
      [346, 264], [432, 278], [508, 318], [580, 304], [640, 254], [730, 238], [806, 262],
      [866, 302], [934, 290], [990, 252], [1062, 250], [1140, 260], [1217, 254], [1296, 262],
      [1386, 272], [1458, 312], [1496, 382], [1492, 464], [1500, 528], [1540, 598], [1550, 676],
      [1542, 742],
    ],
    front: [
      [1528, -196], [1508, -118], [1436, -68], [1340, -72], [1244, -98], [1150, -70], [1048, -52],
      [950, -64], [868, -92], [784, -66], [690, -56], [606, -72], [520, -104], [432, -68],
      [330, -50], [230, -62], [142, -112], [84, -190],
    ],
    bandFront: [
      [1508, -92], [1430, -60], [1312, -66], [1196, -58], [1070, -72], [940, -56], [812, -68],
      [682, -54], [552, -70], [424, -56], [296, -66], [172, -60], [96, -92],
    ],
    left: 60,
    right: 1540,
  },
  tall: {
    around: [
      [58, 1362], [84, 1306], [62, 1232], [46, 1158], [58, 1076], [98, 1012], [82, 936], [46, 866],
      [50, 786], [92, 712], [104, 652], [60, 588], [48, 510], [78, 422], [142, 362], [214, 346],
      [280, 372], [340, 376], [396, 332], [470, 312], [540, 316], [596, 318], [660, 314],
      [742, 336], [806, 390], [842, 470], [850, 562], [806, 648], [798, 724], [844, 800],
      [858, 878], [834, 958], [800, 1030], [838, 1104], [856, 1186], [826, 1262], [814, 1330],
      [840, 1386],
    ],
    front: [
      [852, -140], [812, -74], [734, -54], [642, -66], [590, -84], [530, -72], [448, -50],
      [366, -64], [306, -86], [246, -66], [160, -50], [90, -74], [50, -150],
    ],
    bandFront: [
      [824, -84], [738, -52], [604, -66], [448, -48], [304, -64], [160, -50], [84, -80],
    ],
    left: 44,
    right: 856,
  },
}

/** How far the banks of a band may come out into the water. */
export const BAY = 26

function sceneWater(layout: PlotLayout, height: number): Point[] {
  const { around, front } = POND_SHORES[layout]
  return [...around, ...front.map(([x, y]): Point => [x, height + y])]
}

/**
 * The water in a band, as it is when no other follows. It starts above the band, where the near
 * bank of the drawing before it would have been, so together the outlines cover the whole pond.
 */
function bandWater(layout: PlotLayout, height: number): Point[] {
  const { bandFront, left, right } = POND_SHORES[layout]
  const [near, far] = [left + BAY, right - BAY]
  return [
    [near, height - 130], [near, height / 2], [near, -120], [far, -120], [far, height / 2],
    [far, height - 130], ...bandFront.map(([x, y]): Point => [x, height + y]),
  ]
}

export const POND_LAYOUTS: ZoneLayouts = {
  wide: {
    width: 1600,
    height: 1000,
    slots: [
      [348, 438], [702, 416], [1050, 432], [1386, 454], [176, 654], [522, 642],
      [874, 662], [1218, 646], [334, 880], [694, 868], [1046, 882], [1420, 866],
    ],
    plantWidth: { back: 190, front: 205 },
    water: [{ kind: 'open', outline: sceneWater('wide', 1000) }],
    band: {
      height: 330,
      slots: [[174, 204], [424, 222], [682, 194], [940, 220], [1196, 198], [1428, 218]],
      water: [{ kind: 'open', outline: bandWater('wide', 330) }],
    },
  },
  tall: {
    width: 900,
    height: 1600,
    slots: [
      [164, 554], [446, 520], [736, 562], [158, 862], [454, 828], [740, 868],
      [166, 1172], [444, 1140], [734, 1178], [160, 1480], [452, 1450], [738, 1478],
    ],
    plantWidth: { back: 200, front: 210 },
    water: [{ kind: 'open', outline: sceneWater('tall', 1600) }],
    band: {
      height: 620,
      slots: [[162, 218], [448, 186], [738, 222], [160, 520], [452, 490], [736, 516]],
      water: [{ kind: 'open', outline: bandWater('tall', 620) }],
    },
  },
}
