import type { ZoneId } from '../../lib/types.ts'
import { HYDROPONICS } from './Hydroponics.tsx'
import { LAWN } from './Lawn.tsx'
import { ORCHARD } from './Orchard.tsx'
import { PERGOLA } from './Pergola.tsx'
import { POND } from './LotusPond.tsx'
import type { ZoneScene } from './types.ts'

export const ZONE_SCENES: Record<ZoneId, ZoneScene> = {
  lawn: LAWN,
  pond: POND,
  pergola: PERGOLA,
  hydroponics: HYDROPONICS,
  orchard: ORCHARD,
}
