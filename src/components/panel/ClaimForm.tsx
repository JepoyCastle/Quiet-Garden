import { useId, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import type { NewPlant } from '../../hooks/useGarden.ts'
import { NAME_MAX_LENGTH } from '../../lib/gardenRules.ts'
import { PLANT_CATALOG } from '../../lib/plantCatalog.ts'
import { PLANT_TYPES } from '../../lib/types.ts'
import type { PlantType, ZoneId } from '../../lib/types.ts'
import { LeafIcon } from './icons.tsx'
import { NoteField } from './NoteField.tsx'
import { PlantTypePicker } from './PlantTypePicker.tsx'

interface ClaimFormProps {
  headingId: string
  zone: ZoneId
  /** Prefilled when this visitor has introduced themselves before. */
  visitorName: string
  /** Resolves false if the seed did not make it into the ground. */
  onPlant: (input: NewPlant) => Promise<boolean>
}

export function ClaimForm({ headingId, zone, visitorName, onPlant }: ClaimFormProps) {
  const [ownerName, setOwnerName] = useState(visitorName)
  const [type, setType] = useState<PlantType>(
    () => PLANT_TYPES.find((each) => PLANT_CATALOG[each].homeZones[0] === zone) ?? PLANT_TYPES[0],
  )
  const [note, setNote] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [planting, setPlanting] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const nameId = useId()
  const problemId = useId()

  async function plant(event: SubmitEvent) {
    event.preventDefault()
    if (planting) return
    if (!ownerName.trim()) {
      setProblem('The tag needs a name. A nickname is fine.')
      nameRef.current?.focus()
      return
    }
    setPlanting(true)
    await onPlant({ ownerName, type, note })
    setPlanting(false)
  }

  return (
    <form noValidate onSubmit={plant} className="flex min-h-0 flex-col">
      <div className="index-card">
        <div className="tag-panel__scroll">
          <h2 id={headingId} className="tag-panel__heading">
            Plant something here
          </h2>

          <div className="mt-3">
            <label htmlFor={nameId} className="mb-1.5 block font-bold">
              Your name
            </label>
            <div className="cut">
              <input
                ref={nameRef}
                id={nameId}
                data-first-field
                className="field"
                value={ownerName}
                onChange={(event) => {
                  setOwnerName(event.target.value)
                  setProblem(null)
                }}
                maxLength={NAME_MAX_LENGTH}
                autoComplete="nickname"
                required
                aria-invalid={problem !== null}
                aria-describedby={problem ? problemId : undefined}
              />
            </div>
            {problem && (
              <p id={problemId} role="alert" className="mt-2 text-[0.9375rem] font-bold text-[#6f2a1e]">
                {problem}
              </p>
            )}
          </div>

          <div className="mt-4">
            <PlantTypePicker zone={zone} value={type} onChange={setType} />
          </div>

          <div className="mt-2">
            <NoteField
              label="A message for Jepoy (optional)"
              value={note}
              onChange={setNote}
            />
            <p className="mt-1.5 text-[0.9375rem] leading-snug">
              This note is for Jepoy, who keeps the garden. Other visitors will not see it.
            </p>
          </div>
        </div>
      </div>

      <div className="tag-panel__footer">
        <button
          type="submit"
          aria-disabled={planting}
          className="cut cut-press cut-moss flex min-h-[52px] w-full items-center justify-center gap-2.5 text-lg font-bold"
        >
          <LeafIcon />
          Plant this seed
        </button>
      </div>
    </form>
  )
}
