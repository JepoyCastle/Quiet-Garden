import { useId, useState } from 'react'
import type { CSSProperties } from 'react'
import { PLANT_CATALOG } from '../lib/plantCatalog.ts'
import type { GrowthStage, PlantMood, PlantType, ZoneId } from '../lib/types.ts'
import { containerFor, homeContainer, STANDS } from './plants/containers/index.ts'
import { PLANT_ART } from './plants/index.ts'
import './PlantSprite.css'

export interface PlantSpriteProps {
  type: PlantType
  /** 0 seed or cutting, 1 sprout, 2 growing, 3 full bloom or ready to harvest. */
  stage: GrowthStage
  /** Decides what it grows in. Left out, the plant is drawn as it looks at home. */
  zone?: ZoneId
  /** Asleep: paler, a little see-through, drooping or folded. Never withered. */
  isDormant?: boolean
  /** Just watered or out in the rain: perkier, brighter and dewy. */
  isFresh?: boolean
  className?: string
}

/** A steady number in [0, 1) per copy on the page, so neighbours do not sway in unison. */
function phaseFrom(id: string): number {
  let hash = 7
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) % 997
  return ((hash * 0.618034) % 1 + 1) % 1
}

/**
 * A plant as an inline SVG, 200 x 240 with its pot standing at (100, 232). Line weight, movement
 * and shared colours come from PlantSprite.css; the drawings are in plants/, and what they grow in
 * is in plants/containers/.
 */
export function PlantSprite({
  type,
  stage,
  zone = PLANT_CATALOG[type].homeZones[0],
  isDormant = false,
  isFresh = false,
  className = '',
}: PlantSpriteProps) {
  const phase = phaseFrom(useId())
  const [firstStage] = useState(stage)
  const grew = stage !== firstStage
  const mood: PlantMood = isDormant ? 'dormant' : isFresh ? 'fresh' : 'settled'
  const Plant = PLANT_ART[type]
  const { Pot, Front, soil, floats } = containerFor(type, zone)
  const Stand = floats ? undefined : STANDS[zone]
  const [x, y] = homeContainer(type).soil
  const moved = [soil[0] - x, soil[1] - y] as const
  return (
    <svg
      viewBox="0 0 200 240"
      className={`plant-sprite ${className}`}
      data-type={type}
      data-stage={stage}
      data-mood={mood}
      style={{ '--phase': phase } as CSSProperties}
      aria-hidden="true"
    >
      {Stand && <Stand />}
      <Pot />
      <g transform={moved[0] || moved[1] ? `translate(${moved.join(' ')})` : undefined}>
        <g
          key={stage}
          className={grew ? 'plant-body plant-growing' : 'plant-body'}
          style={{ transformOrigin: `${x}px ${y}px` }}
        >
          <Plant stage={stage} mood={mood} />
        </g>
      </g>
      {Front && <Front />}
    </svg>
  )
}
