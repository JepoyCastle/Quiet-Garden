import { useId } from 'react'
import type { ReactNode } from 'react'
import { isAtHome, PLANT_CATALOG, PLANT_GROUPS } from '../../lib/plantCatalog.ts'
import { PLANT_TYPES } from '../../lib/types.ts'
import type { PlantType, ZoneId } from '../../lib/types.ts'
import { PlantSprite } from '../PlantSprite.tsx'
import { LeafIcon } from './icons.tsx'

interface PlantTypePickerProps {
  /** Plants that feel at home here are easiest to find. */
  zone: ZoneId
  value: PlantType
  onChange: (type: PlantType) => void
}

/**
 * One radio group: what feels at home in this zone comes first, then everything else by kind.
 * The line about the chosen plant stays in view, however far the shelf has scrolled.
 */
export function PlantTypePicker({ zone, value, onChange }: PlantTypePickerProps) {
  const radioName = useId()
  const temperamentId = useId()
  const { atHome, elsewhere } = sortForZone(zone)

  const options = (types: readonly PlantType[]) =>
    types.map((type) => (
      <SeedOption
        key={type}
        type={type}
        radioName={radioName}
        checked={type === value}
        onChoose={() => onChange(type)}
      />
    ))

  return (
    <fieldset aria-describedby={temperamentId} className="seed-picker">
      <legend className="font-bold">What would you like to plant?</legend>
      <p id={temperamentId} aria-live="polite" className="seed-picker__chosen">
        <strong>{PLANT_CATALOG[value].label}.</strong> {PLANT_CATALOG[value].temperament}
      </p>
      <div className="seed-shelf">
        <SeedGroup
          home
          columns={ALL_COLUMNS}
          heading={
            <>
              <LeafIcon size={17} /> At home here
            </>
          }
        >
          {options(atHome)}
        </SeedGroup>
        {elsewhere.map(({ group, types }) => (
          <SeedGroup key={group} columns={columnsFor(types.length)} heading={group}>
            {options(types)}
          </SeedGroup>
        ))}
      </div>
    </fieldset>
  )
}

interface SeedGroupProps {
  heading: ReactNode
  /** A `grid-column` value. */
  columns: string
  home?: boolean
  children: ReactNode
}

function SeedGroup({ heading, columns, home, children }: SeedGroupProps) {
  const headingId = useId()
  return (
    <div
      role="group"
      aria-labelledby={headingId}
      className="seed-group"
      data-home={home}
      style={{ gridColumn: columns }}
    >
      <h3 id={headingId} className="seed-group__heading">
        {heading}
      </h3>
      {children}
    </div>
  )
}

interface SeedOptionProps {
  type: PlantType
  radioName: string
  checked: boolean
  onChoose: () => void
}

function SeedOption({ type, radioName, checked, onChoose }: SeedOptionProps) {
  return (
    <label className="seed-option" data-chosen={checked || undefined}>
      <input
        type="radio"
        className="seed-option__radio"
        name={radioName}
        value={type}
        checked={checked}
        onChange={onChoose}
      />
      <PlantSprite type={type} stage={3} isFresh className="seed-option__art" />
      <span className="seed-option__label">{PLANT_CATALOG[type].label}</span>
    </label>
  )
}

const ALL_COLUMNS = '1 / -1'

/** Small groups share a row, so a lone water lily does not take up a shelf of its own. */
function columnsFor(count: number): string {
  return count > 3 ? ALL_COLUMNS : `span ${count}`
}

/** Splits the catalogue so that every plant turns up exactly once. */
function sortForZone(zone: ZoneId) {
  const isNative = (type: PlantType) => PLANT_CATALOG[type].homeZones[0] === zone
  const atHome = PLANT_TYPES.filter((type) => isAtHome(type, zone)).sort(
    (a, b) => Number(isNative(b)) - Number(isNative(a)),
  )
  const elsewhere = PLANT_GROUPS.map((group) => ({
    group,
    types: PLANT_TYPES.filter(
      (type) => PLANT_CATALOG[type].group === group && !isAtHome(type, zone),
    ),
  })).filter(({ types }) => types.length > 0)
  return { atHome, elsewhere }
}
