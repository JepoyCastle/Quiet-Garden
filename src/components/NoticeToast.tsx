import { useState } from 'react'
import type { Notice } from '../hooks/useGarden.ts'
import './controls/toast.css'
import './panel/materials.css'

/**
 * Says what just happened, then fades by itself. The region stays mounted so screen readers
 * keep listening to it.
 */
export function NoticeToast({ notice }: { notice: Notice | null }) {
  return (
    <div role="status" className="toast-region">
      {notice && <Toast key={notice.id} {...notice} />}
    </div>
  )
}

/** Chooses its place when it appears and stays there, also if the menu is closed meanwhile. */
function Toast({ text, at }: Notice) {
  const [place] = useState(() => at ?? (document.querySelector('.menu') ? 'menu' : undefined))
  return (
    <p className="toast cut" data-at={place} style={{ animationDuration: `${readingTime(text)}s` }}>
      {text}
    </p>
  )
}

/** In seconds. Most sentences are short enough for the least. */
function readingTime(text: string): number {
  return Math.max(3.8, text.length * 0.06)
}
