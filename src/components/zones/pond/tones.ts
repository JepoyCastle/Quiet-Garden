import { TONES } from '../../ground/palette.ts'

/** What the pond adds to the shared palette. Pads and reeds are duller than anything planted. */
export const POND_TONES = {
  water: { ...TONES.water, lit: '#97bbbc', dim: '#80a8ad', glint: '#bcd6d2', under: '#46696f', green: '#64908c' },
  pad: { light: '#97ad89', base: '#7f9b79', rust: '#a7a283', rustLight: '#b9b597', vein: '#6c8869' },
  /** Damp stone, between the tones of the dry ones. */
  stone: '#a8ada0',
  reed: { light: '#9db283', base: '#7f9a6c', shade: '#628056', head: '#8a6a4f', headLight: '#a78668' },
  iris: { light: '#c3b8d2', base: '#a294ba', shade: '#8678a2', heart: '#dcc07c' },
} as const
