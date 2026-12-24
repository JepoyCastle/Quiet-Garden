import { useEffect, useId, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { NAME_MAX_LENGTH } from '../../lib/gardenRules.ts'
import type { Visitor } from '../../lib/types.ts'

interface VisitorPickerProps {
  me: Visitor
  /** The first one is the person this browser belongs to. */
  visitors: Visitor[]
  onSwitch: (ownerKey: string) => void
  onAdd: (name: string) => void
}

export function VisitorPicker({ me, visitors, onSwitch, onAdd }: VisitorPickerProps) {
  const [newName, setNewName] = useState('')
  const groupName = useId()
  const newNameId = useId()
  const listRef = useRef<HTMLDivElement>(null)

  // Someone just added sits at the end of the list, which may be scrolled out of sight.
  useEffect(() => {
    const chosen = listRef.current?.querySelector(':checked')?.parentElement
    chosen?.scrollIntoView({ block: 'nearest' })
  }, [me.ownerKey])

  function add(event: SubmitEvent) {
    event.preventDefault()
    if (!newName.trim()) return
    onAdd(newName)
    setNewName('')
  }

  return (
    <div>
      <fieldset>
        <legend className="menu-heading">Visiting as</legend>
        <div ref={listRef} className="marker-list">
          {visitors.map((visitor, index) => (
            <label key={visitor.ownerKey} className="marker-option">
              <input
                type="radio"
                className="sr-only"
                name={groupName}
                value={visitor.ownerKey}
                checked={visitor.ownerKey === me.ownerKey}
                onChange={() => onSwitch(visitor.ownerKey)}
              />
              <span className="truncate">{index === 0 ? selfLabel(visitor) : visitor.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <form onSubmit={add} className="mt-2.5">
        <label htmlFor={newNameId} className="mb-1 block text-[0.9375rem]">
          Add someone
        </label>
        <div className="flex gap-2">
          <div className="menu-field cut min-w-0 flex-1">
            <input
              id={newNameId}
              className="field"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              maxLength={NAME_MAX_LENGTH}
              autoComplete="off"
              placeholder="Their name"
            />
          </div>
          <button type="submit" className="cut cut-press cut-wood min-h-11 px-4 font-bold">
            Add
          </button>
        </div>
      </form>
    </div>
  )
}

function selfLabel(self: Visitor): string {
  return self.name ? `${self.name} (you)` : 'You'
}
