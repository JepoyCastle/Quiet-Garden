import type { CSSProperties } from 'react'
import type { GrowthStage, PlantMood, PlantType } from '../../lib/types.ts'
import './Flurry.css'

const SHAPES = {
  petal: 'M0 -9C5.4 -7 7.4 -1 5.4 4.4C4.2 7.6 2 9 0 9.4C-2.4 8.8 -4.6 7 -5.6 4C-7 -1.4 -5 -7 0 -9Z',
  leaf: 'M-9 7.4C-9.4 -1 -3 -8.4 9 -9C9.2 1.2 1.6 8.4 -9 7.4Z',
  speck: 'M0 -4C2.6 -4 4.2 -2.2 4 0.2C3.8 2.6 2 4 -0.2 4C-2.6 3.8 -4 2.2 -4 -0.2C-3.8 -2.6 -2 -4.2 0 -4Z',
}

interface Loose {
  /** What comes off a plant in bloom, in the colours of its own palette. */
  petals: readonly [string, string]
  /** What comes along, and all there is before it blooms. */
  rest: 'leaf' | 'speck'
  tint: string
}

/** Flowers and trees. The others have nothing that would come loose. */
const LOOSE: Partial<Record<PlantType, Loose>> = {
  sunflower: { petals: ['--petal', '--petal-light'], rest: 'speck', tint: '--seed' },
  daisy: { petals: ['--petal-light', '--petal'], rest: 'speck', tint: '--heart' },
  wildflower: { petals: ['--poppy', '--cornflower'], rest: 'speck', tint: '--daisy-heart' },
  orchid: { petals: ['--wing', '--wing-light'], rest: 'speck', tint: '--heart' },
  waterlily: { petals: ['--rose', '--cream-light'], rest: 'speck', tint: '--stamen' },
  calamansi: { petals: ['--blossom', '--blossom'], rest: 'leaf', tint: '--leaf-deep' },
  mango_tree: { petals: ['--ripe-light', '--ripe-light'], rest: 'leaf', tint: '--leaf-deep' },
  cherry_blossom: { petals: ['--cloud', '--cloud-light'], rest: 'leaf', tint: '--leaf-deep' },
}

/** Where each one goes: sideways and up, then down; and how long it takes over it. */
const WAYS = [
  { from: [-22, 4], across: -58, up: -26, down: 66, turn: -150, seconds: 3 },
  { from: [18, -8], across: 66, up: -34, down: 52, turn: 170, seconds: 3.4 },
  { from: [2, -14], across: 20, up: -46, down: 34, turn: 110, seconds: 2.7 },
] as const

export interface FlurryProps {
  type: PlantType
  stage: GrowthStage
  mood: PlantMood
  /** Height of the crown it comes from, on the 200 x 240 sheet of the plant. */
  crown: number
  onGone: () => void
}

export function hasFlurry(type: PlantType, stage: GrowthStage): boolean {
  return stage >= 2 && LOOSE[type] !== undefined
}

/** Two or three petals or specks of pollen that a touch shakes loose. */
export function Flurry({ type, stage, mood, crown, onGone }: FlurryProps) {
  const loose = LOOSE[type]
  if (!loose) return null
  const { petals, rest, tint } = loose
  const pieces =
    stage === 3
      ? [
          { shape: SHAPES.petal, colour: petals[0] },
          { shape: SHAPES.petal, colour: petals[1] },
          { shape: SHAPES[rest], colour: tint },
        ]
      : [
          { shape: SHAPES[rest], colour: tint },
          { shape: SHAPES[rest], colour: tint },
        ]
  return (
    <svg
      viewBox="0 0 200 240"
      // It wears the plant's own palette.
      className="plant-sprite plant-flurry absolute inset-0 size-full"
      data-type={type}
      data-mood={mood}
      aria-hidden="true"
    >
      {pieces.map(({ shape, colour }, index) => {
        const { from, across, up, down, turn, seconds } = WAYS[index] ?? WAYS[0]
        const last = index === Math.min(1, pieces.length - 1)
        return (
          <g key={index} transform={`translate(${100 + from[0]} ${crown + from[1]})`}>
            <g
              className="flurry-across"
              style={
                {
                  '--across': `${across}px`,
                  '--up': `${up}px`,
                  '--down': `${down}px`,
                  '--turn': `${turn}deg`,
                  '--seconds': `${seconds}s`,
                } as CSSProperties
              }
              onAnimationEnd={(event) => {
                if (last && event.target === event.currentTarget) onGone()
              }}
            >
              <g className="flurry-fall">
                <path d={shape} fill={`var(${colour})`} className="flurry-piece" />
              </g>
            </g>
          </g>
        )
      })}
    </svg>
  )
}
