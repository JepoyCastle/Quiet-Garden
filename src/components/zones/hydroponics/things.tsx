import type { ComponentType } from 'react'
import { TONES } from '../../ground/palette.ts'
import { KITCHEN_TONES } from './tones.ts'

const { wood, copper, steel, cream, rose, lavender, clay, glass, shade } = KITCHEN_TONES
const { leaf, sage } = TONES

/* Kitchen things. Those that hang start at a hook at (0, 0), those that stand have their foot there. */

function Peg() {
  return (
    <>
      <path d="M-5 -5L5 -5L6 6Q0 9 -6 6Z" fill={wood.shade} />
      <path d="M-5 -5L3 -5L3 5Q-2 7 -6 6Z" fill={wood.light} />
    </>
  )
}

function Scissors() {
  return (
    <>
      <path d="M-3 4L6 38L10 78Q5 74 2 66L-6 40ZM12 6L4 38L-1 82Q-6 74 -5 66L-1 38Z" fill={shade} opacity={0.22} transform="translate(5 4)" />
      <path d="M-2 34L4 32L9 74Q3 70 1 62Z" fill={steel.shade} />
      <path d="M3 33L-3 32L-7 78Q-1 74 1 64Z" fill={steel.light} />
      <path
        d="M-9 2C-1 2 1 11 -1 21L4 36L-1 38L-7 24C-16 24 -19 16 -18 10C-17 4 -14 2 -9 2ZM-10 7C-14 8 -14 18 -9 19C-5 19 -5 8 -10 7Z"
        fill={clay.base}
        fillRule="evenodd"
      />
      <path
        d="M11 2C19 3 20 11 18 17C16 23 12 25 7 24L2 38L-3 36L1 20C1 10 3 2 11 2ZM11 7C6 7 5 18 9 19C14 19 15 8 11 7Z"
        fill={clay.light}
        fillRule="evenodd"
      />
      <path d="M-2 34L2 32L4 36L0 39Z" fill={steel.shade} />
      <Peg />
    </>
  )
}

function Towel() {
  return (
    <>
      <path d="M-20 8L30 6L34 100L-14 106Z" fill={shade} opacity={0.22} />
      <path d="M0 -2L-25 9C-24 40 -26 70 -24 98Q-12 102 0 99Q14 96 25 99C27 68 23 40 25 9Z" fill={cream.base} />
      <path d="M0 -2L-25 9C-24 40 -26 70 -24 98Q-16 101 -8 100C-11 66 -8 30 0 -2Z" fill={cream.pale} />
      <path d="M0 -2C6 30 9 64 8 97L14 97C16 64 12 28 0 -2Z" fill={cream.shade} opacity={0.7} />
      <path d="M-25 74Q-12 78 0 75Q14 72 25.5 75L25.5 80Q13 77 0 80Q-12 83 -25 79ZM-25 84Q-12 88 0 85Q14 82 25.5 85L25.5 87Q13 84 0 87Q-12 90 -25 86Z" fill={lavender.base} />
      <Peg />
    </>
  )
}

function DriedHerbs() {
  const sprigs = [
    [-24, 84, -8], [-14, 96, -4], [-2, 100, 0], [10, 95, 5], [22, 82, 9],
  ] as const
  return (
    <>
      <path d="M-18 40Q4 28 26 44Q36 76 24 98Q4 114 -14 98Q-28 70 -18 40Z" fill={shade} opacity={0.18} />
      <path d={sprigs.map(([x, y, bend]) => `M-1.5 14Q${bend} ${y * 0.5} ${x - 1} ${y - 8}L${x + 1} ${y - 8}Q${bend + 3} ${y * 0.5} 1.5 14Z`).join('')} fill={sage.deep} />
      <path
        d={sprigs
          .map(([x, y]) =>
            [0.36, 0.52, 0.68, 0.84, 1]
              .map((t) => {
                const [cx, cy] = [Math.round(x * t), Math.round(14 + (y - 14) * t)]
                return `M${cx} ${cy - 10}q-11 3 -11 14q9 0 11 -14q3 13 11 13q0 -11 -11 -13`
              })
              .join(''),
          )
          .join('')}
        fill={sage.base}
      />
      <path
        d={sprigs
          .map(([x, y]) =>
            [0.44, 0.6, 0.76, 0.92]
              .map((t) => `M${Math.round(x * t) - 1} ${Math.round(6 + (y - 14) * t)}q-9 3 -8 12q8 -2 8 -12`)
              .join(''),
          )
          .join('')}
        fill={sage.light}
      />
      <path d="M-5 12L5 12L6 22L-6 22Z" fill={wood.shade} />
      <path d="M-5 14L5 13L5 15L-5 16ZM-6 18L6 17L6 19L-6 20Z" fill={wood.pale} />
      <path d="M-1 0H1V13H-1Z" fill={wood.shade} />
      <Peg />
    </>
  )
}

function CopperPan() {
  return (
    <>
      <path d="M4 10L12 8L16 40C34 44 38 60 32 74C24 88 0 90 -8 78Q-2 50 4 10Z" fill={shade} opacity={0.22} />
      <path d="M-4 2Q0 -4 4 2L5 42H-5Z" fill={wood.shade} />
      <path d="M-4 2Q-2 -3 0 -2L0 42H-5Z" fill={wood.base} />
      <path d="M-25 62C-26 46 -14 37 1 37C16 37 26 47 25 63C25 78 14 87 0 87C-15 87 -25 77 -25 62Z" fill={copper.shade} />
      <path d="M-25 61C-26 45 -14 36 0 36C15 36 24 46 23 61C23 76 13 84 -1 84C-15 84 -25 76 -25 61Z" fill={copper.base} />
      <path d="M-19 61C-20 49 -11 42 0 42C11 42 18 50 17 61C17 72 9 78 -1 78C-11 78 -19 72 -19 61Z" fill={copper.light} />
      <path d="M-14 58C-14 50 -7 46 1 47C-5 50 -9 55 -9 62Q-10 68 -7 72C-12 70 -14 65 -14 58Z" fill={copper.pale} />
      <Peg />
    </>
  )
}

function SeedJar() {
  return (
    <>
      <path d="M-16 -3Q6 6 34 -2L18 -12Z" fill={shade} opacity={0.28} />
      <path d="M-19 -48Q0 -53 19 -48L20 -5Q0 3 -20 -5Z" fill={glass.light} />
      <path d="M-18 -30Q-8 -35 2 -31Q12 -28 18 -32L19 -6Q0 1 -19 -6Z" fill={clay.light} />
      <path d="M-16 -22a4 3 0 1 0 8 0a4 3 0 1 0 -8 0ZM-5 -13a4 3 0 1 0 8 0a4 3 0 1 0 -8 0ZM5 -23a4 3 0 1 0 8 0a4 3 0 1 0 -8 0ZM9 -10a4 3 0 1 0 8 0a4 3 0 1 0 -8 0ZM-16 -9a4 3 0 1 0 8 0a4 3 0 1 0 -8 0Z" fill={clay.base} />
      <path d="M-14 -45L-8 -46L-8 -6L-14 -8Z" fill={glass.pale} opacity={0.7} />
      <path d="M-18 -58Q0 -63 18 -58L17 -48Q0 -43 -17 -48Z" fill={wood.shade} />
      <path d="M-18 -58Q0 -63 18 -58Q0 -53 -18 -58Z" fill={wood.pale} />
    </>
  )
}

function SpoonCrock() {
  return (
    <>
      <path d="M-16 -3Q6 6 38 -2L18 -14Z" fill={shade} opacity={0.28} />
      <path d="M-9 -34L-15 -66C-24 -72 -22 -88 -14 -89C-6 -88 -4 -74 -11 -66L-4 -34Z" fill={wood.base} />
      <path d="M-1 -34L1 -74C-5 -80 -4 -96 3 -96C10 -96 11 -80 5 -74L4 -34Z" fill={wood.light} />
      <path d="M6 -34L14 -60L10 -76Q17 -84 23 -74L18 -59L11 -34Z" fill={wood.shade} />
      <path d="M-19 -42Q0 -36 19 -42L17 -4Q0 3 -17 -4Z" fill={cream.base} />
      <path d="M-19 -42Q-10 -39 -3 -39L-5 -1Q-13 -2 -17 -4Z" fill={cream.pale} />
      <path d="M12 -40L19 -42L17 -4L11 -2Z" fill={cream.shade} />
      <path d="M-18.6 -30Q0 -24 18.4 -30L18 -25Q0 -19 -18.3 -25Z" fill={lavender.base} />
      <path d="M-20 -43Q0 -48 20 -43Q0 -36 -20 -43Z" fill={cream.shade} />
    </>
  )
}

function OilBottle() {
  return (
    <>
      <path d="M-12 -3Q6 5 30 -2L12 -12Z" fill={shade} opacity={0.28} />
      <path d="M-5 -78L5 -78L6 -58C14 -54 15 -48 15 -40L14 -4Q0 2 -14 -4L-15 -40C-15 -48 -14 -54 -6 -58Z" fill={sage.light} />
      <path d="M-14.5 -34Q0 -30 14.5 -34L14 -4Q0 2 -14 -4Z" fill={sage.base} />
      <path d="M-11 -46L-6 -50L-6 -4L-11 -5Z" fill={glass.pale} opacity={0.6} />
      <path d="M-3 -30H12V-12H-3Z" fill={cream.pale} />
      <path d="M0 -24H9V-22H0ZM0 -19H7V-17H0Z" fill={wood.shade} />
      <path d="M-5 -86L5 -86L5 -74L-5 -74Z" fill={wood.base} />
    </>
  )
}

function Bowls() {
  return (
    <>
      <path d="M-20 -3Q6 6 44 -2L24 -10Z" fill={shade} opacity={0.28} />
      <path d="M-28 -21Q0 -16 28 -21C26 -10 16 -3 12 -1Q0 2 -12 -1C-18 -4 -26 -10 -28 -21Z" fill={rose} />
      <path d="M-24 -33Q0 -28 24 -33C24 -24 16 -17 11 -15Q0 -13 -11 -15C-17 -18 -24 -24 -24 -33Z" fill={cream.base} />
      <path d="M-24 -33Q-14 -30 -8 -30C-9 -24 -7 -18 -4 -14Q-9 -14 -11 -15C-17 -18 -24 -24 -24 -33Z" fill={cream.pale} />
      <path d="M-25 -34Q0 -40 25 -34Q0 -27 -25 -34Z" fill={cream.shade} />
    </>
  )
}

function CressPot() {
  const stems = [-15, -10, -5, 0, 5, 10, 15] as const
  return (
    <>
      <path d="M-14 -3Q6 5 34 -2L16 -12Z" fill={shade} opacity={0.28} />
      <path d={stems.map((x, index) => `M${x * 0.8 - 1} -26Q${x} -40 ${x * 1.3} ${-46 - (index % 3) * 5}h1.500Q${x + 2} -40 ${x * 0.8 + 1} -26Z`).join('')} fill={leaf.shade} />
      <path
        d={stems
          .map((x, index) => `M${Math.round(x * 1.3) + 0.5} ${-45 - (index % 3) * 5}q-9 -9 -11 -1q3 6 11 1q8 5 11 -1q-2 -8 -11 1`)
          .join('')}
        fill={leaf.base}
      />
      <path d={stems.map((x, index) => `M${Math.round(x * 1.1) + 0.5} ${-34 - (index % 2) * 5}q-8 -8 -10 -1q3 5 10 1`).join('')} fill={leaf.light} />
      <path d="M-18 -27L18 -27L14 -3Q0 2 -14 -3Z" fill={clay.base} />
      <path d="M-18 -27L-6 -27L-6 -1Q-11 -2 -14 -3Z" fill={clay.light} />
      <path d="M-20 -32Q0 -28 20 -32L19 -23Q0 -19 -19 -23Z" fill={clay.shade} />
      <path d="M-20 -32Q0 -28 20 -32L19.8 -27Q0 -23 -19.8 -27Z" fill={clay.light} />
    </>
  )
}

export type Standing = 'seeds' | 'spoons' | 'oil' | 'bowls' | 'cress'
export type Hanging = 'scissors' | 'towel' | 'herbs' | 'pan'

export const THINGS: Record<Standing | Hanging, ComponentType> = {
  seeds: SeedJar,
  spoons: SpoonCrock,
  oil: OilBottle,
  bowls: Bowls,
  cress: CressPot,
  scissors: Scissors,
  towel: Towel,
  herbs: DriedHerbs,
  pan: CopperPan,
}
