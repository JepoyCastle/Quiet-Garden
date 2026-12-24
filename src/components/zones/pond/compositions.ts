import type { PlotLayout } from '../../../lib/layouts/index.ts'
import type { Shrub } from '../../ground/compositions.ts'
import type { Point } from '../../ground/shapes.ts'
import type { SoftBank } from './Edging.tsx'
import type { PadCluster } from './LilyPads.tsx'
import type { PlacedStone } from './Stones.tsx'
import type { Light } from './Water.tsx'
import type { Clump } from './WaterPlants.tsx'

/** Everything placed by hand around and on the pond. The waterline is in lib/layouts/pond.ts. */
export interface PondComposition {
  /** The middle of the bridge's near side; the brook runs out below it. */
  bridge: Point
  brook: Point[]
  lights: Light[]
  depths: Light[]
  pads: PadCluster[]
  /** Flat rocks that just clear the water. */
  rocks: PlacedStone[]
  /** Where the grass comes down to the water and no stones lie. */
  soft: SoftBank[]
  /** Growing behind the stones of the far bank. */
  behind: Clump[]
  /** Growing in front of the stones. */
  inFront: Clump[]
  shrubs: Shrub[]
}

const wide: PondComposition = {
  bridge: [1217, 258],
  brook: [
    [1217, 290], [1220, 210], [1206, 140], [1240, 70], [1210, 0], [1262, -90], [1220, -240],
    [1290, -720],
  ],
  lights: [
    { at: [760, 536], reach: 262 },
    { at: [1346, 742], reach: 176 },
    { at: [322, 752], reach: 158 },
    { at: [1130, 350], reach: 120 },
  ],
  depths: [
    { at: [430, 566], reach: 190 },
    { at: [1090, 680], reach: 220 },
    { at: [800, 846], reach: 180 },
  ],
  pads: [
    { at: [252, 366], count: 3 },
    { at: [560, 372], count: 4 },
    { at: [1474, 648], count: 4 },
    { at: [716, 726], count: 3 },
    { at: [150, 806], count: 4 },
    { at: [1116, 566], count: 2 },
    { at: [906, 360], count: 2 },
    { at: [1238, 856], count: 3 },
  ],
  rocks: [[[1440, 372], 33], [[1394, 350], 19], [[196, 486], 30], [[226, 512], 16]],
  soft: [[516, 312, 74], [874, 298, 58], [146, 500, 62], [1492, 440, 60], [520, 898, 58], [1244, 904, 50]],
  behind: [
    { at: [176, 306], reach: 60, tall: 128, kind: 'reed' },
    { at: [520, 296], reach: 50, tall: 78, kind: 'iris' },
    { at: [1474, 318], reach: 50, tall: 116, kind: 'reed' },
  ],
  inFront: [
    { at: [872, 304], reach: 26, tall: 58, kind: 'iris' },
    { at: [128, 508], reach: 30, tall: 70, kind: 'iris' },
    { at: [1510, 450], reach: 26, tall: 82, kind: 'reed' },
    { at: [66, 962], reach: 52, tall: 124, kind: 'reed' },
    { at: [1540, 968], reach: 44, tall: 80, kind: 'iris' },
  ],
  shrubs: [
    { at: [58, 296], size: 76, seed: 61 },
    { at: [-26, 350], size: 62, seed: 62, sage: true },
    { at: [312, 220], size: 40, seed: 63, sage: true },
    { at: [672, 206], size: 34, seed: 64 },
    { at: [738, 212], size: 26, seed: 65, sage: true },
    { at: [1562, 292], size: 70, seed: 66, sage: true },
    { at: [1654, 370], size: 80, seed: 67 },
    { at: [1700, 850], size: 86, seed: 68, sage: true },
    { at: [-110, 790], size: 96, seed: 69 },
    { at: [-240, 210], size: 130, seed: 70, sage: true },
    { at: [1850, 180], size: 140, seed: 71 },
  ],
}

const tall: PondComposition = {
  bridge: [594, 320],
  brook: [
    [594, 352], [598, 272], [580, 200], [620, 130], [588, 60], [640, -40], [600, -200], [660, -720],
  ],
  lights: [
    { at: [430, 676], reach: 206 },
    { at: [640, 1010], reach: 152 },
    { at: [240, 1326], reach: 150 },
    { at: [600, 1310], reach: 130 },
  ],
  depths: [
    { at: [270, 770], reach: 170 },
    { at: [600, 1190], reach: 190 },
    { at: [420, 1440], reach: 170 },
  ],
  pads: [
    { at: [146, 632], count: 3 },
    { at: [310, 440], count: 3 },
    { at: [758, 716], count: 3 },
    { at: [302, 976], count: 3 },
    { at: [606, 1090], count: 2 },
    { at: [766, 1312], count: 4 },
    { at: [138, 1278], count: 3 },
    { at: [312, 1446], count: 2 },
  ],
  rocks: [[[776, 440], 31], [[730, 412], 18], [[142, 1008], 28], [[176, 1032], 15]],
  soft: [
    [306, 372, 62], [98, 676, 60], [800, 688, 62], [88, 1004, 48], [810, 1024, 58],
    [818, 1300, 54], [306, 1516, 46],
  ],
  behind: [
    { at: [128, 362], reach: 54, tall: 122, kind: 'reed' },
    { at: [306, 356], reach: 42, tall: 72, kind: 'iris' },
    { at: [806, 370], reach: 46, tall: 108, kind: 'reed' },
  ],
  inFront: [
    { at: [82, 690], reach: 30, tall: 88, kind: 'reed' },
    { at: [818, 700], reach: 30, tall: 66, kind: 'iris' },
    { at: [822, 1044], reach: 30, tall: 90, kind: 'reed' },
    { at: [44, 1566], reach: 42, tall: 108, kind: 'reed' },
    { at: [850, 1564], reach: 36, tall: 74, kind: 'iris' },
  ],
  shrubs: [
    { at: [32, 340], size: 70, seed: 61 },
    { at: [-70, 400], size: 72, seed: 62, sage: true },
    { at: [226, 292], size: 34, seed: 63, sage: true },
    { at: [404, 284], size: 26, seed: 64 },
    { at: [876, 340], size: 66, seed: 66, sage: true },
    { at: [990, 430], size: 84, seed: 67 },
    { at: [1020, 1240], size: 88, seed: 68, sage: true },
    { at: [-110, 1080], size: 90, seed: 69 },
    { at: [90, 150], size: 88, seed: 70, sage: true },
    { at: [330, 110], size: 56, seed: 71 },
  ],
}

export const POND_COMPOSITIONS: Record<PlotLayout, PondComposition> = { wide, tall }
