import { useId, useState } from 'react'
import { RainIcon } from '../panel/icons.tsx'

interface RainSwitchProps {
  raining: boolean
  onChange: (raining: boolean) => Promise<void>
}

export function RainSwitch({ raining, onChange }: RainSwitchProps) {
  const [changing, setChanging] = useState(false)
  const labelId = useId()
  const hintId = useId()

  async function toggle() {
    if (changing) return
    setChanging(true)
    try {
      await onChange(!raining)
    } finally {
      setChanging(false)
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={raining}
      aria-labelledby={labelId}
      aria-describedby={hintId}
      onClick={() => void toggle()}
      className="flex w-full items-center gap-3 text-left"
    >
      <RainIcon size={26} className="shrink-0 text-dew-deep" />
      <span className="flex-1">
        <span id={labelId} className="menu-heading block">
          Rain
        </span>
        <span id={hintId} className="block text-[0.9375rem] leading-snug">
          Gives every plant a drink.
        </span>
      </span>
      <span className="rain-switch" data-on={raining} aria-hidden="true">
        <span className="rain-switch__pebble" />
      </span>
    </button>
  )
}
