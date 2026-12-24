import type { ComponentType } from 'react'
import type { Point } from '../geometry.ts'

/** What a plant grows in. Drawn on the sprite's 200 x 240 sheet, standing at (100, 232). */
export interface Container {
  /** Middle of the soil or water surface. The plant is moved so that it grows from here. */
  soil: Point
  /** Everything behind the plant: the shadow, the pot, the soil. */
  Pot: ComponentType
  /** Anything that passes in front of the plant, such as the cords of a basket. */
  Front?: ComponentType
  /** Where the twine of the name tag loops around the pot; null if there is nothing to tie it to. */
  twine: Twine | null
  /** Rests on water by itself, so it needs no stepping stone in the pond. */
  floats?: boolean
}

export interface Twine {
  left: number
  right: number
  y: number
  sag: number
}
