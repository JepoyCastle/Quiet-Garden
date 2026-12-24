import { useRef, useState } from 'react'
import type { KeyboardEvent, SubmitEvent } from 'react'
import { flushSync } from 'react-dom'
import { NoteField } from './NoteField.tsx'

interface TagNoteProps {
  note: string
  editable: boolean
  emptyLabel?: string
  editLabel?: string
  /** Resolves false if it could not be saved. */
  onSave: (note: string) => Promise<boolean>
}

/** The handwritten line on a tag. Its owner can rewrite it in place. */
export function TagNote({
  note,
  editable,
  onSave,
  emptyLabel = 'No note on this tag.',
  editLabel = 'Edit note',
}: TagNoteProps) {
  // The draft is its own state, so a garden refresh cannot overwrite what is being typed.
  const [draft, setDraft] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const editButtonRef = useRef<HTMLButtonElement>(null)

  function startEditing() {
    flushSync(() => setDraft(note))
    inputRef.current?.focus()
  }

  function stopEditing() {
    flushSync(() => setDraft(null))
    editButtonRef.current?.focus()
  }

  async function save(event: SubmitEvent) {
    event.preventDefault()
    if (draft === null || saving) return
    setSaving(true)
    const saved = await onSave(draft)
    setSaving(false)
    if (saved) stopEditing()
  }

  function cancelOnEscape(event: KeyboardEvent) {
    // An open menu uses the first Escape for itself.
    if (event.key !== 'Escape' || event.defaultPrevented || event.nativeEvent.isComposing) return
    // Marks the key as used, so the panel stays open.
    event.preventDefault()
    if (!saving) stopEditing()
  }

  if (draft !== null) {
    return (
      <form onSubmit={save} onKeyDown={cancelOnEscape} className="text-left">
        <NoteField
          label="Your message for Jepoy"
          value={draft}
          onChange={setDraft}
          inputRef={inputRef}
          readOnly={saving}
        />
        <div className="mt-3 flex items-center gap-4">
          <button type="submit" className="cut cut-press cut-moss min-h-11 px-4 font-bold">
            Save note
          </button>
          <button type="button" className="quiet-button px-1" onClick={stopEditing} disabled={saving}>
            Cancel
          </button>
        </div>
      </form>
    )
  }

  return (
    <>
      {note ? (
        <p className="written-note">{note}</p>
      ) : (
        <p className="text-soil-deep">{emptyLabel}</p>
      )}
      {editable && (
        <button ref={editButtonRef} type="button" className="quiet-button" onClick={startEditing}>
          {editLabel}
        </button>
      )}
    </>
  )
}
