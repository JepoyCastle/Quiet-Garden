import { useCallback, useId, useRef, useState } from 'react'
import type { TimeOfDay } from '../lib/timeOfDay.ts'
import type { Visitor } from '../lib/types.ts'
import './controls/controls.css'
import { LightPicker } from './controls/LightPicker.tsx'
import { RainSwitch } from './controls/RainSwitch.tsx'
import { SoundButton } from './controls/SoundButton.tsx'
import { TryThingsOut } from './controls/TryThingsOut.tsx'
import { useDismiss } from './controls/useDismiss.ts'
import { VisitorPicker } from './controls/VisitorPicker.tsx'
import { WoodSlice } from './controls/WoodSlice.tsx'
import { CloseIcon, MenuIcon } from './panel/icons.tsx'
import './panel/materials.css'
import { PaperSheet } from './panel/PaperSheet.tsx'

export interface ControlsBarProps {
  me: Visitor
  visitors: Visitor[]
  raining: boolean
  daysAhead: number
  /** The light by the visitor's own clock. */
  localTime: TimeOfDay
  /** A light being tried on, or null to follow the clock. */
  lightPreview: TimeOfDay | null
  soundOn: boolean
  onSwitchVisitor: (ownerKey: string) => void
  onAddVisitor: (name: string) => void
  onSetRaining: (raining: boolean) => Promise<void>
  onPreviewLight: (time: TimeOfDay | null) => void
  onToggleSound: () => void
  onSkipDay: () => void
  onReset: () => Promise<void>
}

/** Small corner menu: who is visiting, the rain, the light, and tools for trying things out. */
export function ControlsBar({
  me,
  visitors,
  raining,
  daysAhead,
  localTime,
  lightPreview,
  soundOn,
  onSwitchVisitor,
  onAddVisitor,
  onSetRaining,
  onPreviewLight,
  onToggleSound,
  onSkipDay,
  onReset,
}: ControlsBarProps) {
  const [open, setOpen] = useState(false)
  const cornerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  const close = useCallback(() => {
    setOpen(false)
    // Waits for a press outside to settle: if it landed on something focusable, leave it there.
    window.setTimeout(() => {
      const active = document.activeElement
      if (active === null || active === document.body) buttonRef.current?.focus()
    })
  }, [])
  useDismiss(cornerRef, open, close)

  async function startOver() {
    await onReset()
    close()
  }

  return (
    <div ref={cornerRef} className="corner" data-open={open}>
      {!open && (
        <p className="visiting-caption cut">
          Visiting as{' '}
          <span className="visiting-caption__who">
            {me.name || 'you'}
            {daysAhead > 0 && `, +${daysAhead} ${daysAhead === 1 ? 'day' : 'days'}`}
          </span>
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
              <VisitorPicker
                me={me}
                visitors={visitors}
                onSwitch={onSwitchVisitor}
                onAdd={onAddVisitor}
              />
            </div>
            <div className="menu__part">
              <RainSwitch raining={raining} onChange={onSetRaining} />
            </div>
            <div className="menu__part">
              <LightPicker
                localTime={localTime}
                preview={lightPreview}
                onPreview={onPreviewLight}
              />
            </div>
            <div className="menu__part">
              <TryThingsOut daysAhead={daysAhead} onSkipDay={onSkipDay} onStartOver={startOver} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
