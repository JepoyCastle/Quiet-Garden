import { useEffect } from 'react'
import type { RefObject } from 'react'

/**
 * Marks the plants outside the window with `data-resting`, so the style sheet can hold them still:
 * swaying where nobody sees it would only cost slower devices their smoothness.
 */
export function useRestOutside(
  scroller: RefObject<HTMLElement | null>,
  /** Changes whenever other plants are in the garden than before. */
  plantKeys: string,
) {
  useEffect(() => {
    const view = scroller.current
    if (!view) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          target.toggleAttribute('data-resting', !isIntersecting)
        }
      },
      { root: view },
    )
    view.querySelectorAll('.garden-plant').forEach((plant) => observer.observe(plant))
    return () => observer.disconnect()
  }, [scroller, plantKeys])
}
