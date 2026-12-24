import type { PlotLayout } from '../../lib/layouts/index.ts'
import { runOn, SEAM } from './onward.ts'
import type { Onward } from './onward.ts'
import { blob, closedPath, speck } from './shapes.ts'
import type { Point, Random } from './shapes.ts'

export type { PlotLayout }

/** A shrub, hedge clump or tree crown. `size` is its half width. */
export interface Shrub {
  at: Point
  size: number
  seed: number
  sage?: boolean
}

/** A low creeping carpet, such as thyme or moss, softening a bed. */
export interface Carpet {
  at: Point
  reach: Point
  sage?: boolean
  blooming?: boolean
}

/**
 * One hand-placed drawing of the garden, in its own units. Drawing may spill far outside the
 * frame: whatever the window shows around the plot is the same meadow, continued.
 */
export interface Composition {
  width: number
  height: number
  /** Drives every loose detail, and keeps the ids of this drawing apart from the others. */
  seed: number
  /** Set when more garden follows below, or came before: how this drawing meets its neighbours. */
  onward?: Onward
  lawn: Point[]
  beds: Point[][]
  carpets: Carpet[]
  /** Low clumps growing in the beds, mostly along the foot of the wall. */
  clumps: Shrub[]
  /** Centre line of the stepping stones, from the gate towards the viewer. */
  path: Point[]
  /** The unpaved trail that carries on over the meadow, away from the gate. Strips have none. */
  trail: Point[]
  /** Where the sun lies along the path. */
  sunlit: Point[]
  /** Foot of the wall on the garden side, each piece starting at the gate. */
  walls: Point[][]
  /** Behind the wall, drawn before it. */
  shrubsBehind: Shrub[]
  /** Around the garden, drawn after the wall. */
  shrubsAround: Shrub[]
}

/** The first drawing also has the things there is only one of. */
export interface Scene extends Composition {
  pond: { at: Point; scale: number }
  gate: Point
  wateringCan: Point
}

const wide: Scene = {
  width: 1600,
  height: 1000,
  seed: 1600,
  lawn: [
    [30, 700], [30, 560], [58, 400], [150, 290], [330, 226], [600, 200], [1020, 200], [1350, 226],
    [1500, 290], [1582, 420], [1592, 600], [1586, 710], [1630, 800], [1646, 900], [1604, 1010],
    [1470, 1048], [1250, 1062], [1000, 1092], [700, 1078], [430, 1098], [200, 1064], [30, 1046],
    [-42, 950], [-34, 850], [12, 770],
  ],
  beds: [
    // Border along the back wall and down the left side, drawn in between plants.
    [
      [70, 1006], [52, 900], [60, 780], [66, 640], [74, 500], [116, 394], [204, 320], [340, 276],
      [560, 250], [790, 242], [880, 256], [908, 310], [890, 372], [836, 402], [750, 396], [680, 372],
      [596, 398], [500, 394], [434, 424], [352, 440], [272, 442], [232, 500], [186, 552], [156, 612],
      [186, 672], [224, 726], [204, 784], [164, 838], [186, 896], [218, 950], [196, 1004], [130, 1022],
    ],
    // Island inside the bend of the path.
    [
      [280, 652], [296, 600], [352, 574], [430, 584], [500, 570], [560, 540], [644, 546], [686, 594],
      [664, 648], [592, 676], [560, 722], [590, 772], [656, 806], [660, 858], [592, 888], [510, 882],
      [438, 912], [356, 936], [276, 922], [252, 866], [282, 810], [324, 760], [314, 704],
    ],
    // Crescent wrapped around the pond.
    [
      [926, 556], [956, 510], [1024, 494], [1100, 512], [1180, 552], [1262, 558], [1326, 594],
      [1330, 654], [1296, 712], [1304, 780], [1348, 838], [1332, 900], [1264, 920], [1190, 940],
      [1136, 984], [1052, 1010], [978, 1002], [962, 952], [1012, 912], [1090, 898], [1158, 852],
      [1196, 780], [1196, 700], [1150, 640], [1072, 598], [984, 596],
    ],
    // Border down the right side.
    [
      [1108, 270], [1206, 250], [1332, 272], [1438, 324], [1508, 402], [1540, 500], [1552, 640],
      [1554, 800], [1558, 940], [1536, 1002], [1464, 1010], [1404, 976], [1404, 918], [1448, 868],
      [1470, 812], [1430, 760], [1396, 706], [1408, 646], [1450, 590], [1436, 526], [1372, 494],
      [1330, 440], [1290, 404], [1216, 406], [1140, 398], [1092, 354], [1084, 306],
    ],
  ],
  carpets: [
    { at: [474, 416], reach: [74, 24], blooming: true },
    { at: [690, 388], reach: [62, 22], sage: true },
    { at: [470, 292], reach: [70, 20], sage: true },
    { at: [222, 440], reach: [54, 26], sage: true },
    { at: [104, 612], reach: [58, 30], blooming: true },
    { at: [118, 846], reach: [62, 28], sage: true },
    { at: [474, 634], reach: [70, 34], blooming: true },
    { at: [398, 760], reach: [90, 40], sage: true },
    { at: [470, 838], reach: [44, 24] },
    { at: [1130, 552], reach: [54, 24], sage: true },
    { at: [1262, 740], reach: [62, 34], blooming: true },
    { at: [1170, 920], reach: [56, 24], sage: true },
    { at: [1326, 372], reach: [58, 24], blooming: true },
    { at: [1502, 570], reach: [56, 28], sage: true },
    { at: [1500, 820], reach: [58, 28], blooming: true },
  ],
  clumps: [
    { at: [232, 338], size: 30, seed: 71 },
    { at: [268, 326], size: 22, seed: 72, sage: true },
    { at: [458, 284], size: 26, seed: 73, sage: true },
    { at: [496, 282], size: 34, seed: 74 },
    { at: [684, 270], size: 30, seed: 75 },
    { at: [716, 274], size: 21, seed: 76, sage: true },
    { at: [892, 292], size: 30, seed: 77, sage: true },
    { at: [1110, 294], size: 32, seed: 78 },
    { at: [1148, 300], size: 20, seed: 79, sage: true },
    { at: [1326, 296], size: 34, seed: 80, sage: true },
    { at: [1364, 308], size: 24, seed: 81 },
    { at: [1514, 580], size: 30, seed: 82 },
    { at: [82, 616], size: 32, seed: 83 },
    { at: [80, 850], size: 27, seed: 84, sage: true },
    { at: [1524, 830], size: 26, seed: 85, sage: true },
    { at: [1188, 660], size: 24, seed: 86, sage: true },
    { at: [470, 736], size: 30, seed: 87 },
  ],
  path: [
    [1020, 226], [1020, 320], [984, 416], [900, 494], [808, 566], [752, 656], [750, 756], [798, 856],
    [836, 950], [842, 1060], [812, 1190], [740, 1340], [700, 1520],
  ],
  sunlit: [
    [1020, 320], [984, 416], [900, 494], [808, 566], [752, 656], [750, 756], [798, 856], [836, 950],
  ],
  trail: [[1020, 214], [1030, 120], [1090, 40], [1070, -60], [960, -150], [930, -260], [1000, -400]],
  pond: { at: [962, 706], scale: 1 },
  gate: [1020, 224],
  wateringCan: [890, 852],
  walls: [
    [[962, 222], [800, 212], [560, 218], [330, 244], [180, 292], [92, 360], [46, 460], [34, 580], [40, 700]],
    [[1078, 224], [1210, 222], [1350, 244], [1465, 298], [1540, 380], [1574, 480], [1582, 600], [1572, 710]],
  ],
  shrubsBehind: [
    { at: [700, 168], size: 74, seed: 11 },
    { at: [600, 178], size: 52, seed: 12, sage: true },
    { at: [1180, 172], size: 66, seed: 13, sage: true },
    { at: [1500, 226], size: 88, seed: 14 },
    { at: [1590, 280], size: 72, seed: 15, sage: true },
    { at: [24, 330], size: 78, seed: 16, sage: true },
    { at: [-224, 176], size: 176, seed: 17 },
    { at: [-430, 60], size: 200, seed: 18, sage: true },
    { at: [1790, 130], size: 190, seed: 19 },
    { at: [2010, 330], size: 160, seed: 20, sage: true },
    { at: [-680, 260], size: 200, seed: 21 },
    { at: [2320, 120], size: 230, seed: 22 },
    { at: [380, -210], size: 150, seed: 23, sage: true },
    { at: [1240, -240], size: 180, seed: 24 },
  ],
  shrubsAround: [
    { at: [14, 744], size: 50, seed: 31, sage: true },
    { at: [-46, 800], size: 70, seed: 32 },
    { at: [1586, 738], size: 46, seed: 33 },
    { at: [1658, 800], size: 78, seed: 34, sage: true },
    { at: [-230, 960], size: 140, seed: 35, sage: true },
    { at: [-440, 700], size: 120, seed: 36 },
    { at: [1880, 960], size: 150, seed: 37 },
    { at: [2160, 760], size: 120, seed: 38, sage: true },
    { at: [-160, 1290], size: 170, seed: 39 },
    { at: [1700, 1330], size: 180, seed: 40, sage: true },
  ],
}

const tall: Scene = {
  width: 900,
  height: 1600,
  seed: 900,
  lawn: [
    [14, 740], [10, 560], [44, 400], [140, 296], [280, 250], [590, 236], [780, 256], [872, 350],
    [896, 520], [890, 670], [926, 770], [958, 900], [934, 1030], [914, 1150], [956, 1290],
    [968, 1430], [926, 1570], [830, 1662], [650, 1684], [450, 1672], [220, 1698], [60, 1652],
    [-30, 1540], [-62, 1400], [-26, 1260], [-18, 1130], [-54, 1000], [-36, 870],
  ],
  beds: [
    // Back border, folding round to the left.
    [
      [38, 760], [32, 640], [52, 500], [106, 392], [200, 326], [324, 292], [432, 290], [464, 328],
      [446, 384], [392, 420], [312, 424], [240, 446], [208, 500], [176, 552], [128, 600], [130, 650],
      [184, 690], [196, 740], [160, 780], [92, 792],
    ],
    [
      [246, 606], [274, 562], [350, 552], [398, 590], [390, 648], [338, 700], [334, 756], [386, 802],
      [394, 862], [352, 904], [282, 900], [250, 850], [268, 780], [270, 700],
    ],
    [
      [684, 360], [720, 316], [788, 320], [842, 378], [868, 480], [874, 600], [860, 690], [786, 706],
      [712, 690], [694, 636], [736, 578], [766, 508], [736, 454], [688, 416],
    ],
    [[488, 578], [520, 530], [594, 514], [646, 548], [642, 606], [582, 634], [514, 624]],
    // Left border, lower half.
    [
      [36, 1020], [36, 950], [96, 916], [174, 934], [194, 988], [156, 1040], [120, 1096], [134, 1152],
      [180, 1190], [190, 1244], [148, 1288], [76, 1288], [34, 1230], [36, 1120],
    ],
    // Below the pond.
    [
      [282, 1132], [306, 1084], [390, 1072], [478, 1032], [580, 1010], [676, 1032], [772, 1032],
      [866, 1046], [874, 1108], [796, 1146], [700, 1142], [610, 1118], [500, 1146], [400, 1186],
      [312, 1180],
    ],
    [
      [484, 1308], [516, 1260], [600, 1246], [694, 1272], [790, 1266], [868, 1306], [874, 1416],
      [862, 1520], [872, 1592], [810, 1624], [710, 1602], [600, 1608], [498, 1588], [492, 1528],
      [562, 1494], [664, 1506], [734, 1460], [706, 1384], [624, 1358], [528, 1358],
    ],
    [[158, 1522], [190, 1474], [272, 1460], [336, 1492], [332, 1552], [264, 1582], [184, 1574]],
  ],
  carpets: [
    { at: [226, 400], reach: [66, 28], sage: true },
    { at: [72, 610], reach: [48, 30], blooming: true },
    { at: [438, 344], reach: [44, 22] },
    { at: [304, 728], reach: [44, 34], sage: true },
    { at: [826, 520], reach: [48, 32], blooming: true },
    { at: [76, 1098], reach: [48, 32], sage: true },
    { at: [454, 1100], reach: [50, 25], blooming: true },
    { at: [672, 1090], reach: [48, 24], sage: true },
    { at: [672, 1318], reach: [46, 26], blooming: true },
    { at: [812, 1448], reach: [58, 34], sage: true },
    { at: [672, 1558], reach: [46, 25] },
  ],
  clumps: [
    { at: [246, 346], size: 27, seed: 91 },
    { at: [212, 354], size: 18, seed: 92, sage: true },
    { at: [446, 320], size: 24, seed: 93, sage: true },
    { at: [698, 366], size: 25, seed: 94, sage: true },
    { at: [848, 530], size: 24, seed: 95 },
    { at: [54, 626], size: 25, seed: 96 },
    { at: [56, 1104], size: 23, seed: 97 },
    { at: [848, 1450], size: 26, seed: 98, sage: true },
  ],
  path: [
    [592, 254], [584, 350], [524, 442], [458, 530], [448, 640], [462, 760], [440, 880], [352, 966],
    [268, 1040], [222, 1140], [256, 1250], [350, 1340], [420, 1430], [430, 1540], [404, 1680],
    [430, 1860],
  ],
  sunlit: [
    [584, 350], [524, 442], [458, 530], [448, 640], [462, 760], [440, 880], [352, 966], [268, 1040],
  ],
  trail: [[592, 240], [600, 150], [650, 70], [620, -30], [500, -110], [440, -200], [500, -320], [600, -460]],
  pond: { at: [664, 812], scale: 0.98 },
  gate: [592, 252],
  wateringCan: [386, 1262],
  walls: [
    [[534, 250], [400, 254], [260, 274], [140, 318], [62, 392], [26, 500], [18, 620], [22, 740]],
    [[650, 252], [750, 266], [834, 322], [876, 420], [886, 540], [884, 660]],
  ],
  shrubsBehind: [
    { at: [440, 208], size: 62, seed: 51 },
    { at: [356, 222], size: 44, seed: 52, sage: true },
    { at: [800, 236], size: 74, seed: 53 },
    { at: [40, 330], size: 66, seed: 54, sage: true },
    { at: [-150, 210], size: 150, seed: 55 },
    { at: [1050, 200], size: 160, seed: 56, sage: true },
    { at: [-420, 330], size: 190, seed: 57, sage: true },
    { at: [1330, 360], size: 180, seed: 58 },
    { at: [84, 66], size: 54, seed: 59, sage: true },
    { at: [152, 84], size: 34, seed: 60 },
  ],
  shrubsAround: [
    { at: [2, 786], size: 44, seed: 61, sage: true },
    { at: [902, 698], size: 42, seed: 62 },
    { at: [-120, 900], size: 100, seed: 63 },
    { at: [1030, 860], size: 104, seed: 64, sage: true },
    { at: [-200, 1430], size: 130, seed: 65, sage: true },
    { at: [1080, 1400], size: 130, seed: 66 },
    { at: [60, 1800], size: 110, seed: 67 },
    { at: [820, 1820], size: 120, seed: 68, sage: true },
  ],
}

const SCENES: Record<PlotLayout, Scene> = { wide, tall }

/** The scene, either with its own front edge or running on into the first strip below it. */
export function sceneOf(layout: PlotLayout, extended: boolean): Scene {
  const scene = SCENES[layout]
  if (!extended) return scene
  const until = scene.height + SEAM
  return {
    ...scene,
    onward: { until, ...runOn(layout, scene.height, 0, SEAM) },
    shrubsAround: scene.shrubsAround.filter(({ at: [, y] }) => y < until),
  }
}

/** The stretch to strew with details, and how many it needs compared to the scene. */
export function stretchOf({ height, onward }: Composition, top: number, belowFront: number) {
  if (onward?.from === undefined) return { top, bottom: height + belowFront, share: 1 }
  const { from, until, sceneHeight } = onward
  return { top: from, bottom: until, share: (until - from) / (sceneHeight + belowFront - top) }
}

/**
 * For whatever crosses the seam: shows only this drawing's own share of it. The meadow starts a
 * hair lower than the lawn, or its paler green would shine through the soft edge of the cut.
 */
export function clipOf({ onward, seed }: Composition, layer: 'meadow' | 'lawn'): string | undefined {
  return onward?.from === undefined ? undefined : `url(#strip-${layer}-${seed})`
}

/**
 * Draws one of the many tiny things. The strips below the scene go on for as long as the garden
 * grows, so theirs are simpler.
 */
export function drawTiny(
  { onward }: Composition,
  random: Random,
  at: Point,
  radiusX: number,
  radiusY: number,
  corners: number,
  wobble: number,
): string {
  if (onward?.from !== undefined) return speck(random, at, radiusX, radiusY)
  return closedPath(blob(random, at, radiusX, radiusY, corners, wobble))
}

/** Whether something this deep stays clear of the strip below. */
export function endsBefore({ onward }: Composition, y: number, depth: number): boolean {
  return y + depth < (onward?.until ?? Infinity)
}

/** Things at the back are drawn a little smaller. 0 at the wall, 1 at the front. */
export function nearness(y: number, height: number): number {
  return Math.min(1, Math.max(0, (y / height - 0.22) / 0.78))
}
