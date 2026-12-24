import { useCallback, useId, useRef, useState } from 'react'
import type { MoodId } from '../lib/moodMusic.ts'
import type { KeeperSignIn } from '../lib/keeper.ts'
import { isSupabaseConfigured } from '../lib/supabase.ts'
import type { Visitor } from '../lib/types.ts'
import './controls/controls.css'
import { KeeperUnlock } from './controls/KeeperUnlock.tsx'
import { MusicPicker } from './controls/MusicPicker.tsx'
import { SoundButton } from './controls/SoundButton.tsx'
import { useDismiss } from './controls/useDismiss.ts'
import { WoodSlice } from './controls/WoodSlice.tsx'
import { CloseIcon, MenuIcon } from './panel/icons.tsx'
import './panel/materials.css'
import { PaperSheet } from './panel/PaperSheet.tsx'

export interface ControlsBarProps {
  me: Visitor
  soundOn: boolean
  musicOn: boolean
  mood: MoodId
  keeper: boolean
  onToggleSound: () => void
  onToggleMusic: () => void
  onMood: (mood: MoodId) => void
  onKeeperSignIn: (email: string, password: string) => Promise<KeeperSignIn>
  onKeeperSignOut: () => Promise<void>
}

/** Small corner menu: who is visiting, music, and the keeper's way in. */
export function ControlsBar({
  me,
  soundOn,
  musicOn,
  mood,
  keeper,
  onToggleSound,
  onToggleMusic,
  onMood,
  onKeeperSignIn,
  onKeeperSignOut,
}: ControlsBarProps) {
  const [open, setOpen] = useState(false)
  const cornerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  const close = useCallback(() => {
    setOpen(false)
    window.setTimeout(() => {
      const active = document.activeElement
      if (active === null || active === document.body) buttonRef.current?.focus()
    })
  }, [])
  useDismiss(cornerRef, open, close)

  return (
    <div ref={cornerRef} className="corner" data-open={open}>
      {!open && (
        <p className="visiting-caption cut">
          Visiting as <span className="visiting-caption__who">{me.name || 'you'}</span>
        </p>
      )}
      <SoundButton on={soundOn} onToggle={onToggleSound} />
      <button
        ref={buttonRef}
        type="button"
        className="menu-button"
        aria-label="Garden menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <WoodSlice />
        {open ? <CloseIcon /> : <MenuIcon />}
      </button>

      {open && (
        <div id={menuId} role="group" aria-label="Garden menu" className="menu">
          <PaperSheet seed="menu" />
          <div className="menu__scroll">
            <div className="menu__part">
              <h2 className="menu-heading">Visiting as</h2>
              <p className="mt-1.5">{me.name || 'you'}</p>
              <p className="mt-1.5 text-[0.9375rem] leading-snug">
                This browser remembers you. Each visitor can keep two plants, and water only their
                own.
              </p>
            </div>
            <div className="menu__part">
              <MusicPicker on={musicOn} mood={mood} onToggle={onToggleMusic} onMood={onMood} />
            </div>
            {/* A garden that stays in this browser has no other visitors, and no keeper. */}
            {isSupabaseConfigured() && (
              <div className="menu__part">
                <KeeperUnlock
                  unlocked={keeper}
                  onSignIn={onKeeperSignIn}
                  onSignOut={onKeeperSignOut}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
