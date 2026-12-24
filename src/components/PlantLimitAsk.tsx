import { PLANT_CATALOG } from '../lib/plantCatalog.ts'
import { MAX_PLANTS_PER_DEVICE } from '../lib/visitorRules.ts'
import type { Plant } from '../lib/types.ts'
import { ZONES } from '../lib/zones.ts'
import { PaperSheet } from './panel/PaperSheet.tsx'
import './panel/materials.css'
import './welcome.css'

interface PlantLimitAskProps {
  mine: Plant[]
  onKeepAndPlant: () => void
  onRemoveThenPlant: (plantId: string) => void
  onCancel: () => void
}

/** Asked when this browser already has a plant and tries to add another. */
export function PlantLimitAsk({
  mine,
  onKeepAndPlant,
  onRemoveThenPlant,
  onCancel,
}: PlantLimitAskProps) {
  const atLimit = mine.length >= MAX_PLANTS_PER_DEVICE
  const only = mine.length === 1 ? mine[0] : null

  return (
    <div className="welcome" role="presentation">
      <div className="welcome__card" role="dialog" aria-modal="true" aria-labelledby="plant-limit-title">
        <PaperSheet seed="plant-limit" />
        <p className="welcome__kicker">Your plants</p>
        <h2 id="plant-limit-title">
          {atLimit ? 'You already have two plants' : 'You already have a plant'}
        </h2>
        <p>
          {atLimit
            ? 'Each visitor can keep two plants. Remove one if you want to plant here instead.'
            : 'You can plant in another part of the garden, or remove your existing plant and put this one in its place.'}
        </p>
        {only && (
          <p>
            Your {PLANT_CATALOG[only.type].label.toLowerCase()} is growing at the{' '}
            {ZONES[only.zoneId].name}.
          </p>
        )}
        <div className="welcome__actions">
          {!atLimit && (
            <button type="button" className="cut cut-press cut-moss min-h-11 px-4 font-bold" onClick={onKeepAndPlant}>
              Plant another
            </button>
          )}
          {mine.map((plant) => (
            <button
              key={plant.id}
              type="button"
              className="quiet-button"
              onClick={() => onRemoveThenPlant(plant.id)}
            >
              Remove {PLANT_CATALOG[plant.type].label.toLowerCase()} at {ZONES[plant.zoneId].name}
            </button>
          ))}
          <button type="button" className="quiet-button" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
