import { useEffect } from 'react'
import type { RefObject } from 'react'

/** Calls `onDismiss` for Escape or a press outside `areaRef`, while `active`. */
export function useDismiss(
  areaRef: RefObject<HTMLElement | null>,
  active: boolean,
  onDismiss: () => void,
) {
  useEffect(() => {
    if (!active) return
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !areaRef.current?.contains(event.target)) onDismiss()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return
      // Runs in the capture phase and marks the key as used, so the plant panel stays open.
      event.preventDefault()
      onDismiss()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown, { capture: true })
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown, { capture: true })
    }
  }, [areaRef, active, onDismiss])
}
