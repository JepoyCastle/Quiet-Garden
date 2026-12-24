import { useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { LAYOUTS, waterIn } from '../lib/layouts/index.ts'
import type { Point, ZoneLayout } from '../lib/layouts/index.ts'
import type { TimeOfDay } from '../lib/timeOfDay.ts'
import type { ZoneId } from '../lib/types.ts'
import { useMediaQuery } from './panel/useMediaQuery.ts'
import { createBasin } from './wildlife/basin.ts'
import { Bubbles } from './wildlife/Bubbles.tsx'
import { Butterflies } from './wildlife/Butterflies.tsx'
import { Glints } from './wildlife/Glints.tsx'
import { Koi } from './wildlife/Koi.tsx'
import { Leaves } from './wildlife/Leaves.tsx'
import { Fireflies, Pollen } from './wildlife/Lights.tsx'
import { pondIslands } from './wildlife/pondIslands.ts'
import { Ripples, TapRings } from './wildlife/Ripples.tsx'
import { Sunbeams } from './wildlife/Sunbeams.tsx'
import { useWaterTaps } from './wildlife/taps.ts'
import './wildlife/Water.css'
import './ZoneWildlife.css'

export interface ZoneWildlifeProps {
  /**
   * `water` lies on the ground, under the plants, and `near` flies among them; both are as big as
   * the land and measured in scene units (1 unit is `var(--u)`). `sky` fills the window.
   */
  layer: 'water' | 'near' | 'sky'
  zone: ZoneId
  plot: ZoneLayout
  /** Extra strips of garden below the scene. */
  bands: number
  timeOfDay: TimeOfDay
  raining: boolean
  /** Where the flowers in full bloom are, in scene units. */
  blooms: readonly Point[]
  /** The whole garden; taps and pointer moves on it bubble up to here. */
  land: RefObject<HTMLElement | null>
  /** Someone tapped open water. */
  onWaterTouched: () => void
}

type LayerProps = Omit<ZoneWildlifeProps, 'layer'> & {
  root: RefObject<HTMLDivElement | null>
  still: boolean
}

const LAYERS = { water: InTheWater, near: AmongThePlants, sky: InTheAir }

/** The small life of a zone. All of it is decoration, and there is never more than a handful. */
export function ZoneWildlife({ layer, ...garden }: ZoneWildlifeProps) {
  const root = useRef<HTMLDivElement>(null)
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const Layer = LAYERS[layer]
  return (
    <div ref={root} className="wildlife" data-layer={layer} aria-hidden="true">
      <Layer key={garden.zone} root={root} still={still} {...garden} />
    </div>
  )
}

function InTheWater({ zone, plot, bands, raining, land, root, still, onWaterTouched }: LayerProps) {
  const sheet = useMemo(() => ({ root, plot }), [root, plot])
  const [pond, glass, inGlass] = useMemo(() => {
    const water = waterIn(plot, bands)
    const behindGlass = water.filter(({ kind }) => kind === 'glass')
    const islands = zone === 'pond' ? pondIslands(plot === LAYOUTS.pond.wide ? 'wide' : 'tall') : []
    const open = createBasin(water.filter(({ kind }) => kind === 'open'), islands)
    return [open, behindGlass, createBasin(behindGlass)]
  }, [zone, plot, bands])
  const taps = useWaterTaps(land, sheet, pond, onWaterTouched)
  return (
    <>
      {pond.outlines.length > 0 && (
        <>
          {zone === 'pond' && <Koi sheet={sheet} basin={pond} land={land} taps={taps} still={still} />}
          <Glints sheet={sheet} basin={pond} count={zone === 'pond' ? 7 : 3} half={40} clear={22} />
          <Ripples sheet={sheet} basin={pond} raining={raining} />
          <TapRings basin={pond} taps={taps} still={still} />
        </>
      )}
      {glass.length > 0 && (
        <>
          <Glints sheet={sheet} basin={inGlass} count={9} half={46} clear={9} behindGlass />
          <Bubbles sheet={sheet} glass={glass} />
        </>
      )}
    </>
  )
}

function AmongThePlants({ zone, plot, timeOfDay, raining, blooms, land, root, still }: LayerProps) {
  const sheet = useMemo(() => ({ root, plot }), [root, plot])
  const sunny = !raining && timeOfDay !== 'night'
  if (zone === 'lawn') {
    return <Butterflies sheet={sheet} land={land} blooms={blooms} out={sunny} still={still} />
  }
  return zone === 'orchard' ? <Leaves sheet={sheet} /> : null
}

function InTheAir({ zone, timeOfDay, raining, land, still }: LayerProps) {
  const sunny = !raining && timeOfDay !== 'night'
  const dusk = timeOfDay === 'night' || timeOfDay === 'golden'
  return (
    <>
      {(zone === 'lawn' || zone === 'orchard') && <Pollen out={sunny} />}
      {zone === 'pergola' && <Sunbeams timeOfDay={timeOfDay} out={sunny} />}
      <Fireflies timeOfDay={timeOfDay} out={dusk} land={land} still={still} />
    </>
  )
}
