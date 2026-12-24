import { useState } from 'react'
import {
  describeGrowth,
  describePlant,
  describeTimeAgo,
  getPlantView,
} from '../../lib/gardenRules.ts'
import { PLANT_CATALOG, stageLabel } from '../../lib/plantCatalog.ts'
import type { Plant } from '../../lib/types.ts'
import { PlantSprite } from '../PlantSprite.tsx'
import { Splash } from '../plants/Splash.tsx'
import { LeafIcon, WateringCanIcon } from './icons.tsx'
import { PaintedGround } from './PaintedGround.tsx'
import { TagNote } from './TagNote.tsx'

interface PlantDetailsProps {
  headingId: string
  plant: Plant
  visitorKey: string
  now: number
  raining: boolean
  splashCount: number
  onWater: () => Promise<void>
  onUpdateNote: (note: string) => Promise<boolean>
}

export function PlantDetails({
  headingId,
  plant,
  visitorKey,
  now,
  raining,
  splashCount,
  onWater,
  onUpdateNote,
}: PlantDetailsProps) {
  const [splashesBefore] = useState(splashCount)
  const wateredHere = splashCount > splashesBefore
  const view = getPlantView(plant, now, raining)
  const isMine = plant.ownerKey === visitorKey
  const typeName = PLANT_CATALOG[plant.type].label

  return (
    <>
      <div className="index-card">
        <div className="tag-panel__scroll plant-details">
          <div className="plant-details__name">
            <h2 id={headingId} className="tag-panel__heading">
              {describePlant(plant)}
            </h2>
            <p className="mt-0.5">
              {typeName}, {stageLabel(plant.type, view.stage).toLowerCase()}
            </p>
            {isMine && (
              <p className="mt-1 inline-flex items-center gap-1 text-[0.9375rem] font-bold text-[#2f4429]">
                <LeafIcon size={17} />
                Yours
              </p>
            )}
          </div>

          <div className="plant-details__portrait">
            <PaintedGround mood={view.mood} raining={raining} />
            <div className="plant-details__plant">
              <PlantSprite
                type={plant.type}
                stage={view.stage}
                zone={plant.zoneId}
                isDormant={view.mood === 'dormant'}
                isFresh={view.mood === 'fresh'}
                className="size-full"
              />
              {wateredHere && (
                <Splash
                  key={splashCount}
                  type={plant.type}
                  stage={view.stage}
                  zone={plant.zoneId}
                  className="absolute inset-0 size-full"
                />
              )}
            </div>
          </div>

          <div className="plant-details__note">
            <TagNote note={plant.note} editable={isMine} onSave={onUpdateNote} />
          </div>

          <div className="plant-details__facts">
            <p>{describeLastWatering(plant, visitorKey, now)}</p>
            {view.mood === 'dormant' && <p>Asleep. A drink will wake it.</p>}
            <p>{describeGrowth(plant, now)}</p>
          </div>
        </div>
      </div>

      <div className="tag-panel__footer">
        <button
          type="button"
          onClick={() => void onWater()}
          className="cut cut-press cut-dew flex min-h-14 w-full items-center justify-center gap-3 text-xl font-bold"
        >
          <WateringCanIcon
            key={splashCount}
            size={28}
            className={wateredHere ? 'watering-can--tipped' : undefined}
          />
          Water
        </button>
      </div>
    </>
  )
}

function describeLastWatering(plant: Plant, visitorKey: string, now: number): string {
  if (plant.lastWateredAt === null) return 'Not watered yet.'
  const by = plant.lastWateredByKey === visitorKey ? 'you' : plant.lastWateredByName
  const when = `Watered ${describeTimeAgo(plant.lastWateredAt, now)}`
  return by ? `${when}, by ${by}.` : `${when}.`
}
