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
  keeper: boolean
  onWater: () => Promise<void>
  onUpdateNote: (note: string) => Promise<boolean>
  onRemove: () => Promise<boolean>
}

export function PlantDetails({
  headingId,
  plant,
  visitorKey,
  now,
  raining,
  splashCount,
  keeper,
  onWater,
  onUpdateNote,
  onRemove,
}: PlantDetailsProps) {
  const [splashesBefore] = useState(splashCount)
  const [removing, setRemoving] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const wateredHere = splashCount > splashesBefore
  const view = getPlantView(plant, now, raining)
  const isMine = plant.ownerKey === visitorKey
  const canWater = isMine || keeper
  const canSee = isMine || keeper
  const typeName = PLANT_CATALOG[plant.type].label

  return (
    <>
      <div className="index-card">
        <div className="tag-panel__scroll plant-details">
          <div className="plant-details__name">
            <h2 id={headingId} className="tag-panel__heading">
              {describePlant(plant, isMine || keeper)}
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

          {canSee && (
            <div className="plant-details__note">
              <TagNote
                note={plant.note}
                editable={isMine}
                onSave={onUpdateNote}
                emptyLabel={isMine ? 'No message for Jepoy yet.' : 'No message on this tag.'}
                editLabel="Edit message"
              />
            </div>
          )}

          <div className="plant-details__facts">
            <p>{describeLastWatering(plant, visitorKey, now, keeper)}</p>
            {view.mood === 'dormant' && <p>Asleep. A drink will wake it.</p>}
            <p>{describeGrowth(plant, now)}</p>
          </div>
        </div>
      </div>

      <div className="tag-panel__footer">
        {canWater ? (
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
        ) : (
          <p className="px-1 text-center text-[0.9375rem] leading-snug">
            Only the person who planted this can water it.
          </p>
        )}
        {isMine &&
          (confirmRemove ? (
            <div className="mt-3" role="group" aria-label="Remove this plant">
              <p className="text-[0.9375rem] leading-snug">
                This takes your plant out of the garden. You can plant again afterwards.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                  type="button"
                  className="cut cut-press cut-moss min-h-11 px-3.5 font-bold"
                  disabled={removing}
                  onClick={() => {
                    setRemoving(true)
                    void onRemove().finally(() => setRemoving(false))
                  }}
                >
                  Yes, remove it
                </button>
                <button type="button" className="quiet-button" onClick={() => setConfirmRemove(false)}>
                  Keep it
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="quiet-button mt-3" onClick={() => setConfirmRemove(true)}>
              Remove my plant
            </button>
          ))}
      </div>
    </>
  )
}

function describeLastWatering(
  plant: Plant,
  visitorKey: string,
  now: number,
  keeper: boolean,
): string {
  if (plant.lastWateredAt === null) return 'Not watered yet.'
  const when = `Watered ${describeTimeAgo(plant.lastWateredAt, now)}`
  if (plant.lastWateredByKey === visitorKey) return `${when}, by you.`
  if (keeper && plant.lastWateredByName) return `${when}, by ${plant.lastWateredByName}.`
  return `${when}.`
}
