import { WoodSlice } from './WoodSlice.tsx'

interface SoundButtonProps {
  on: boolean
  onToggle: () => void
}

/** Sound is off until someone asks for it here. */
export function SoundButton({ on, onToggle }: SoundButtonProps) {
  return (
    <button
      type="button"
      className="menu-button sound-button"
      aria-label="Garden sounds"
      aria-pressed={on}
      title={on ? 'Garden sounds are on' : 'Garden sounds are off'}
      onClick={onToggle}
    >
      <WoodSlice />
      <svg
        viewBox="0 0 24 24"
        className="size-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3.5 9.6h3l4.2-3.7v12.2l-4.2-3.7h-3Z" fill="currentColor" />
        {on ? (
          <path d="M14.3 9.2c1.5 1.7 1.5 3.9 0 5.6M17.2 6.8c2.9 3 2.9 7.4 0 10.4" />
        ) : (
          <path d="M15 9.4l5.4 5.4M20.4 9.4L15 14.8" />
        )}
      </svg>
    </button>
  )
}
