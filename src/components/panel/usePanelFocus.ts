import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

const TOUCH = '(hover: none), (pointer: coarse)'

/**
 * Moves focus into the panel whenever `openKey` changes to something new, and hands it back to
 * whatever opened the panel once `openKey` is null. An element marked `data-first-field` gets
 * the focus, except on touch screens, where it would bring up the keyboard.
 */
export function usePanelFocus(panelRef: RefObject<HTMLElement | null>, openKey: string | null) {
  const openerRef = useRef<HTMLElement | null>(null)
  /** Planting a seed swaps the empty spot's button for the plant's, inside the same parent. */
  const openerParentRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const panel = panelRef.current
    const active = document.activeElement
    const focusIsElsewhere =
      active instanceof HTMLElement && active !== document.body && !panel?.contains(active)

    if (openKey === null) {
      if (!focusIsElsewhere) {
        const place = openerParentRef.current
        const opener = openerRef.current?.isConnected
          ? openerRef.current
          : place?.isConnected
            ? place.querySelector('button')
            : // It was in a zone that the visitor has left with the Back button.
              document.querySelector<HTMLElement>('.garden-view')
        opener?.focus({ preventScroll: true })
      }
      openerRef.current = null
      openerParentRef.current = null
      return
    }

    if (focusIsElsewhere) {
      openerRef.current = active
      openerParentRef.current = active.parentElement
    }
    const firstField = window.matchMedia(TOUCH).matches
      ? null
      : panel?.querySelector<HTMLElement>('[data-first-field]')
    ;(firstField ?? panel)?.focus({ preventScroll: true })
  }, [panelRef, openKey])
}
