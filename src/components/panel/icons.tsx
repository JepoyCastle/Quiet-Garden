import type { ReactNode } from 'react'

/** Small flat icons, cut rather than drawn: filled shapes, slightly uneven. Decorative only. */
function Icon({ size = 24, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill="currentColor"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

interface IconProps {
  size?: number
  className?: string
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.3 6.6 6.9 5l5.3 5.2L17.4 5l1.5 1.5-5.1 5.4 5.2 5.4-1.7 1.6-5.2-5.3-5.4 5.2L5.2 17l5.2-5.2Z" />
    </Icon>
  )
}

export function MenuIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4.2 6.3 13 5.8l.2 2.2-8.9.4ZM4 11.1l16-.5.1 2.3-16 .3ZM4.3 16l15.4-.2.2 2.2-15.5.3Z" />
      <path d="M14.6 7.6c.2-2.8 2.2-4.6 5.6-4.6.2 3.3-1.9 5.2-4.7 4.9Z" />
    </Icon>
  )
}

export function LeafIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4.5 19.8c-.8-7.3 4-14.3 15.3-15.6.9 9.5-4.1 15.3-11.8 14.2l-1.8 2.9Zm3.6-3.3c2.3-3.5 4.7-5.7 8-7.7-3.9 1.3-6.8 3.7-8 7.7Z" fillRule="evenodd" />
    </Icon>
  )
}

export function WateringCanIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8.3 9.7 19 9.4l1 10.3-11.3.4-.4-3.5-4.5-6.7-1.5.9-.9-1.5 4-2.5.9 1.5-1 .6 3.2 4.5Z" />
      <path d="M10.2 9.9C10.3 5.6 12 3.5 14.7 3.6c3.5.2 7.9 3.8 8 7.9.1 2.7-1 4.6-3.2 5.7l-.6-1.5c1.5-.8 2.1-2.1 2-4.1-.2-3-3.6-6.1-6.3-6.3-1.7-.1-2.7 1.4-2.7 4.5Z" />
    </Icon>
  )
}

export function RainIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6.2 13.6C3.6 13.5 2.3 12 2.4 10.2c.1-1.7 1.4-2.9 3.3-2.9C6.3 4.7 8.4 3 11.2 3.1c2.7.1 4.7 1.6 5.3 4 2.9-.2 5 1.2 5.1 3.4 0 2-1.6 3.2-4.2 3.2Z" />
      <path d="M8.2 15.6 6.7 20l-1.6-.6 1.5-4.3ZM13 15.5l-1.7 5.3-1.6-.5 1.7-5.2ZM17.8 15.7 16.3 20l-1.6-.6 1.5-4.2Z" />
    </Icon>
  )
}

export function DayIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6.8 16.2c-.2-3.2 2-5.6 5.2-5.6s5.4 2.3 5.3 5.5ZM2.3 17.8l19.4-.3.1 2-19.4.4ZM11.2 4l1.7 0 0 4-1.7 0ZM4.7 7.6l1.2-1.2 2.8 2.7-1.2 1.2ZM18.2 6.3l1.2 1.2-2.8 2.8-1.2-1.2Z" />
    </Icon>
  )
}

export function RestartIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12.2 4.2c4.4 0 7.8 3.5 7.8 7.9s-3.5 7.8-7.9 7.8c-3.8 0-6.9-2.5-7.7-6l2.1-.5c.7 2.6 2.9 4.3 5.6 4.3 3.2 0 5.7-2.5 5.7-5.7s-2.5-5.6-5.7-5.6c-1.7 0-3.2.7-4.2 1.8l2.3 2.2-6.3.9.6-6.2 1.9 1.7c1.4-1.6 3.5-2.6 5.8-2.6Z" />
    </Icon>
  )
}

/** A sprout in a pot with a name tag. */
export function MyPlantIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.9 14.1 18 13.8l.2 2.3-1.1.1-.9 5.7-8.4.2-1-5.8-1-.1ZM9.3 17.5l.3 2.2 4.9-.1.2-2.2Z" fillRule="evenodd" />
      <path d="M11.3 13.3C11.4 11.9 11.3 10.6 11 9.4 7.6 9.7 5.3 8 4.7 4.7c3.1-.4 5.5.8 6.7 3.3C12 4.7 14.7 2.6 19 2.7c.2 4.3-2.2 6.9-6.3 6.9.2 1.2.3 2.4.2 3.7Z" />
    </Icon>
  )
}
