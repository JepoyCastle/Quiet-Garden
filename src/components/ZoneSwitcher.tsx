import { ZONE_IDS } from '../lib/types.ts'
import type { ZoneId } from '../lib/types.ts'
import { ZONES } from '../lib/zones.ts'
import { ZoneIcon } from './controls/ZoneIcon.tsx'
import { MyPlantIcon } from './panel/icons.tsx'
import './panel/materials.css'
import './controls/zones.css'

export interface ZoneSwitcherProps {
  zone: ZoneId
  /** How many plants grow in each zone. */
  counts: Record<ZoneId, number>
  /** How many plants the current visitor has, anywhere in the garden. */
  myPlantCount: number
  onVisit: (zone: ZoneId) => void
  /** Goes to the visitor's plant, or the next one if they have several. */
  onJumpToMine: () => void
}

/**
 * Wooden signs to the five zones: between the title and the menu where there is room, otherwise
 * along the foot of the window. How much each sign shows depends on the space, see zones.css.
 */
export function ZoneSwitcher({ zone, counts, myPlantCount, onVisit, onJumpToMine }: ZoneSwitcherProps) {
  return (
    <nav aria-label="Garden zones" className="zones">
      <div className="zones__row">
        <ul role="list" className="zones__signs">
          {ZONE_IDS.map((id) => (
            <li key={id}>
              <button
                type="button"
                className="zone-sign cut cut-wood cut-press"
                aria-current={id === zone ? 'location' : undefined}
                aria-label={`${ZONES[id].name}, ${plantCount(counts[id])}`}
                onClick={() => onVisit(id)}
              >
                <ZoneIcon zone={id} />
                <span className="zone-sign__name zone-sign__name--full">{ZONES[id].name}</span>
                <span className="zone-sign__name zone-sign__name--short">{ZONES[id].shortName}</span>
                <span className="zone-sign__count">{counts[id]}</span>
              </button>
            </li>
          ))}
        </ul>
        {myPlantCount > 0 && (
          <button
            type="button"
            className="my-plant cut cut-press"
            aria-label="Jump to my plant"
            onClick={onJumpToMine}
          >
            <MyPlantIcon size={26} />
            <span className="my-plant__label">My plant</span>
          </button>
        )}
      </div>
    </nav>
  )
}

function plantCount(count: number): string {
  if (count === 0) return 'no plants yet'
  return count === 1 ? '1 plant' : `${count} plants`
}
