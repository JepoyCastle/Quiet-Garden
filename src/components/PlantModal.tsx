import { useEffect, useId, useRef } from 'react'
import type { NewPlant } from '../hooks/useGarden.ts'
import { LAYOUTS, slotPosition } from '../lib/layouts/index.ts'
import type { PlotLayout } from '../lib/layouts/index.ts'
import { slotKey } from '../lib/slots.ts'
import type { Plant, Slot, Visitor } from '../lib/types.ts'
import { ClaimForm } from './panel/ClaimForm.tsx'
import { CloseIcon } from './panel/icons.tsx'
import './panel/materials.css'
import './panel/panel.css'
import { PlantDetails } from './panel/PlantDetails.tsx'
import { useLinger } from './panel/useLinger.ts'
import { useMediaQuery } from './panel/useMediaQuery.ts'
import { usePanelFocus } from './panel/usePanelFocus.ts'
import { WoodTag } from './panel/WoodTag.tsx'

/** What the visitor clicked: an empty spot to claim, or a plant to look at. */
export type Selection = { kind: 'claim'; slot: Slot } | { kind: 'inspect'; plant: Plant }

export interface PlantModalProps {
  /** null when closed. */
  selection: Selection | null
  me: Visitor
  now: number
  raining: boolean
  splashes: Readonly<Record<string, number>>
  onClose: () => void
  /** How much of the foot of the window the panel hides, in pixels. */
  onCover: (pixels: number) => void
  onClaim: (slot: Slot, input: NewPlant) => Promise<boolean>
  keeper: boolean
  onWater: (plantId: string) => Promise<void>
  onUpdateNote: (plantId: string, note: string) => Promise<boolean>
  onRemove: (plantId: string) => Promise<boolean>
}

/** Matches the closing transition in panel.css. */
const CLOSING_MS = 240

/** Drawer (wide screens) or bottom sheet (phones) for claiming a spot or reading a tag. */
export function PlantModal({
  selection,
  me,
  now,
  raining,
  splashes,
  onClose,
  onCover,
  keeper,
  onClaim,
  onWater,
  onUpdateNote,
  onRemove,
}: PlantModalProps) {
  const panelRef = useRef<HTMLElement>(null)
  const headingId = useId()
  const shown = useLinger(selection, CLOSING_MS)
  const layout = useMediaQuery('(orientation: portrait)') ? 'tall' : 'wide'
  const open = selection !== null

  usePanelFocus(panelRef, selection && selectionKey(selection))

  // Listens on the document because the garden stays clickable, so focus may be out there.
  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [open, onClose])

  // On a phone the panel is a sheet over the foot of the garden; tell the garden how tall it is.
  useEffect(() => {
    const panel = panelRef.current
    if (!open || !panel) return
    const measure = () =>
      onCover(panel.offsetWidth >= document.documentElement.clientWidth ? panel.offsetHeight : 0)
    const observer = new ResizeObserver(measure)
    observer.observe(panel)
    return () => {
      observer.disconnect()
      onCover(0)
    }
  }, [open, onCover])

  if (!shown) return null

  const slot = shown.kind === 'claim' ? shown.slot : shown.plant
  // A new selection or a new visitor starts with clean form fields.
  const contentKey = `${selectionKey(shown)} ${me.ownerKey}`

  return (
    <section
      ref={panelRef}
      role="dialog"
      aria-labelledby={headingId}
      tabIndex={-1}
      inert={!open}
      data-open={open}
      data-side={roomySide(slot, layout)}
      className="tag-panel"
    >
      <div className="tag-panel__board">
        <WoodTag seed={slotKey(slot)} />
      </div>
      {shown.kind === 'claim' ? (
        <ClaimForm
          key={contentKey}
          headingId={headingId}
          zone={shown.slot.zoneId}
          visitorName={me.name}
          onPlant={(input) => onClaim(shown.slot, input)}
        />
      ) : (
        <PlantDetails
          key={contentKey}
          headingId={headingId}
          plant={shown.plant}
          visitorKey={me.ownerKey}
          now={now}
          raining={raining}
          splashCount={splashes[shown.plant.id] ?? 0}
          keeper={keeper}
          onWater={() => onWater(shown.plant.id)}
          onUpdateNote={(note) => onUpdateNote(shown.plant.id, note)}
          onRemove={() => onRemove(shown.plant.id)}
        />
      )}
      <button type="button" className="tag-panel__close" onClick={onClose} aria-label="Close">
        <CloseIcon />
      </button>
    </section>
  )
}

function selectionKey(selection: Selection): string {
  return selection.kind === 'claim' ? `claim ${slotKey(selection.slot)}` : `plant ${selection.plant.id}`
}

/** The side of a wide screen that leaves the chosen spot in view. */
function roomySide({ zoneId, slotIndex }: Slot, layout: PlotLayout): 'left' | 'right' {
  const plot = LAYOUTS[zoneId][layout]
  return slotPosition(plot, slotIndex)[0] > plot.width / 2 ? 'left' : 'right'
}
