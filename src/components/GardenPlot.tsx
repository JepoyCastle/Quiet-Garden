import { memo, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, RefObject } from 'react'
import { getPlantView } from '../lib/gardenRules.ts'
import { bandOf, landHeight, LAYOUTS, plantWidthAt, slotPosition } from '../lib/layouts/index.ts'
import type { PlotLayout, Point, ZoneLayout } from '../lib/layouts/index.ts'
import { PLANT_CATALOG } from '../lib/plantCatalog.ts'
import { bandsNeeded, slotCount, slotKey } from '../lib/slots.ts'
import type { TimeOfDay } from '../lib/timeOfDay.ts'
import type { Plant, Slot, ZoneId } from '../lib/types.ts'
import { ZONES } from '../lib/zones.ts'
import './GardenPlot.css'
import { Ambience } from './ground/Ambience.tsx'
import { EmptySpot } from './ground/EmptySpot.tsx'
import { PlantNode } from './PlantNode.tsx'
import { useGoTo, useKeepInView } from './plot/useKeepInView.ts'
import { useNearbyBands } from './plot/useNearbyBands.ts'
import { useRestOutside } from './plot/useRestOutside.ts'
import { ZONE_SCENES } from './zones/index.ts'
import { ZoneWildlife } from './ZoneWildlife.tsx'

export interface GardenPlotProps {
  zone: ZoneId
  /** Everything growing in this zone. */
  plants: Plant[]
  now: number
  raining: boolean
  timeOfDay: TimeOfDay
  myOwnerKey: string
  keeper: boolean
  splashes: Readonly<Record<string, number>>
  /** The slot whose panel is open, if any. */
  selected: Slot | null
  /** A plant to go to and point out. A new object points it out again. */
  found: { plantId: string } | null
  /** Called when on the way there, with the end of the window that will be clear of it. */
  onArrive: (freeEnd: 'top' | 'foot') => void
  /** How much of the window's foot is hidden behind an open sheet, in pixels. */
  coveredBelow: number
  onSelect: (slot: Slot) => void
  onWaterTouched: () => void
}

const EMPTY_SPOT_SHARE = 0.8

/** Zones under a roof or a trellis. */
const SHELTERED: ReadonlySet<ZoneId> = new Set(['pergola', 'hydroponics'])

function layoutFor(width: number, height: number): PlotLayout {
  return width >= height ? 'wide' : 'tall'
}

/**
 * Measures the window for the style sheet, which works out the size of everything from it. Container
 * units would do that without a script, but in browsers that do not know them the whole garden is
 * 0 pixels tall: iPhones that stay on iOS 15, and older Androids.
 */
function usePlotLayout(container: RefObject<HTMLElement | null>): PlotLayout {
  const [layout, setLayout] = useState(() => layoutFor(window.innerWidth, window.innerHeight))
  useLayoutEffect(() => {
    const view = container.current
    if (!view) return
    const fit = ({ width, height }: DOMRectReadOnly) => {
      view.style.setProperty('--view-w', `${width}px`)
      view.style.setProperty('--view-h', `${height}px`)
      setLayout(layoutFor(width, height))
    }
    fit(view.getBoundingClientRect())
    const observer = new ResizeObserver(([entry]) => {
      if (entry) fit(entry.contentRect)
    })
    observer.observe(view)
    return () => observer.disconnect()
  }, [container])
  return layout
}

const units = (length: number) => `calc(var(--u) * ${Math.round(length * 10) / 10})`

/** One zone of the garden: its ground, the plants and the places still free. */
export function GardenPlot({
  zone,
  plants,
  now,
  raining,
  timeOfDay,
  myOwnerKey,
  keeper,
  splashes,
  selected,
  found,
  onArrive,
  coveredBelow,
  onSelect,
  onWaterTouched,
}: GardenPlotProps) {
  const view = useRef<HTMLElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const land = useRef<HTMLDivElement>(null)
  const layout = usePlotLayout(view)
  const plot = LAYOUTS[zone][layout]
  const { Marker, backdrop, afloat } = ZONE_SCENES[zone]

  const bands = bandsNeeded(zone, plants.map((plant) => plant.slotIndex))
  const near = useNearbyBands(scroller, land, plot, bands)
  const isNear = (band: number) => band >= near.first && band <= near.last

  const plantBySlot = new Map(plants.map((plant) => [plant.slotIndex, plant]))
  // Glows once for every time it is found, and not again whenever it is painted anew.
  const [glowing, setGlowing] = useState(found)
  const [lastFound, setLastFound] = useState(found)
  if (found !== lastFound) {
    setLastFound(found)
    setGlowing(found)
  }

  const selectedIndex = selected?.zoneId === zone ? selected.slotIndex : null
  const foundIndex = plants.find((plant) => plant.id === found?.plantId)?.slotIndex ?? null
  useKeepInView(scroller, selectedIndex, coveredBelow)
  useGoTo(scroller, foundIndex, found, onArrive)
  useRestOutside(scroller, plants.map(slotKey).join())

  const paint = (part: Part) => (
    <>
      <Scene zone={zone} part={part} layout={layout} extended={bands > 0} />
      {Array.from({ length: bands }, (_, band) => (
        <Strip
          key={band}
          zone={zone}
          part={part}
          layout={layout}
          index={band}
          last={band === bands - 1}
          drawn={isNear(band)}
        />
      ))}
    </>
  )

  const wildlife = {
    zone,
    plot,
    bands,
    timeOfDay,
    raining,
    land,
    onWaterTouched,
    blooms: plants
      .filter((plant) => PLANT_CATALOG[plant.type].group === 'Flowers')
      .map((plant) => ({ plant, look: getPlantView(plant, now, raining) }))
      .filter(({ look }) => look.stage === 3 && look.mood !== 'dormant')
      .map(({ plant }) => bloomOf(plot, plant.slotIndex)),
  }

  return (
    <section
      ref={view}
      // Takes the focus when what had it is gone, see usePanelFocus.
      tabIndex={-1}
      aria-label={ZONES[zone].name}
      className="garden-view"
      data-panel={selected ? '' : undefined}
      data-raining={raining || undefined}
      style={{ backgroundColor: backdrop }}
    >
      {/* A new one for every zone, so each starts at its beginning and nothing is still gliding. */}
      <div ref={scroller} key={zone} className="garden-scroll">
        <div
          ref={land}
          className="garden-land"
          data-covered={coveredBelow > 0 || undefined}
          style={
            {
              '--scene-w': plot.width,
              '--scene-h': plot.height,
              '--land-h': landHeight(plot, bands),
              // Some ground after the last strip; the scene has its own.
              '--foot': bands > 0 ? 70 : 0,
              '--covered': `${coveredBelow}px`,
            } as CSSProperties
          }
        >
          <div className="garden-ground">
            <div className="garden-frame">{paint('ground')}</div>
          </div>
          <div className="garden-frame">
            <ZoneWildlife layer="water" {...wildlife} />
            {afloat && paint('afloat')}
            <ul role="list" aria-label={`Spots in the ${ZONES[zone].name}`} className="garden-slots">
              {Array.from({ length: slotCount(zone, bands) }, (_, slotIndex) => {
                const slot = { zoneId: zone, slotIndex }
                const plant = plantBySlot.get(slotIndex)
                const drawn = isNear(bandOf(plot, slotIndex))
                return (
                  <li
                    key={slotKey(slot)}
                    className={plant ? 'garden-plant' : 'garden-gap'}
                    data-slot={slotIndex}
                    data-found={(plant && plant.id === glowing?.plantId) || undefined}
                    onAnimationEnd={(event) => {
                      if (event.animationName === 'found-glow') setGlowing(null)
                    }}
                    style={placeAt(plot, slotIndex, plant !== undefined)}
                  >
                    {plant ? (
                      <PlantNode
                        plant={plant}
                        view={getPlantView(plant, now, raining)}
                        isMine={plant.ownerKey === myOwnerKey}
                        showNote={keeper || plant.ownerKey === myOwnerKey}
                        showName={keeper || plant.ownerKey === myOwnerKey}
                        splashCount={splashes[plant.id] ?? 0}
                        selected={slotIndex === selectedIndex}
                        drawn={drawn}
                        onSelect={() => onSelect(slot)}
                      />
                    ) : (
                      <EmptySpot
                        number={slotIndex + 1}
                        selected={slotIndex === selectedIndex}
                        Marker={Marker}
                        drawn={drawn}
                        onClaim={() => onSelect(slot)}
                      />
                    )}
                  </li>
                )
              })}
            </ul>
            <ZoneWildlife layer="near" {...wildlife} />
          </div>
        </div>
      </div>
      <Ambience open={!SHELTERED.has(zone)} timeOfDay={timeOfDay} raining={raining} />
      <ZoneWildlife layer="sky" {...wildlife} />
    </section>
  )
}

function placeAt(plot: ZoneLayout, slotIndex: number, planted: boolean) {
  const [x, y] = slotPosition(plot, slotIndex)
  const width = plantWidthAt(plot, y)
  return {
    left: units(x),
    top: units(y),
    width: units(planted ? width : width * EMPTY_SPOT_SHARE),
    '--plant-w': Math.round(width * 10) / 10,
    // Nearer plants stand in front of farther ones, whatever order the keyboard visits them in.
    zIndex: Math.round(y),
    '--to-left': Math.round(x),
    '--to-right': Math.round(plot.width - x),
  } as CSSProperties
}

/** Roughly where the flower itself is, a good way above the foot of the pot. */
function bloomOf(plot: ZoneLayout, slotIndex: number): Point {
  const [x, y] = slotPosition(plot, slotIndex)
  return [x, y - plantWidthAt(plot, y) * 0.85]
}

/** The painting itself, or what lies over the creatures in its water. */
type Part = 'ground' | 'afloat'

function partOf(zone: ZoneId, part: Part) {
  return part === 'ground' ? ZONE_SCENES[zone] : ZONE_SCENES[zone].afloat
}

interface SceneProps {
  zone: ZoneId
  part: Part
  layout: PlotLayout
  extended: boolean
}

/** Memoised, because it is a large drawing and nothing that happens in the garden changes it. */
const Scene = memo(function Scene({ zone, part, layout, extended }: SceneProps) {
  const drawing = partOf(zone, part)
  if (!drawing) return null
  const { Ground } = drawing
  const { width, height } = LAYOUTS[zone][layout]
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="garden-scene"
      style={{ top: 0, height: units(height) }}
      aria-hidden="true"
      focusable="false"
    >
      <Ground layout={layout} extended={extended} />
    </svg>
  )
})

interface StripProps {
  zone: ZoneId
  part: Part
  layout: PlotLayout
  index: number
  last: boolean
  drawn: boolean
}

const Strip = memo(function Strip({ zone, part, layout, index, last, drawn }: StripProps) {
  // Once drawn it stays, so scrolling back and forth costs nothing.
  const [wasDrawn, setWasDrawn] = useState(drawn)
  if (drawn && !wasDrawn) setWasDrawn(true)
  const drawing = partOf(zone, part)
  if (!wasDrawn || !drawing) return null
  const { Band } = drawing
  const { width, height, band } = LAYOUTS[zone][layout]
  return (
    <svg
      viewBox={`0 0 ${width} ${band.height}`}
      className="garden-scene"
      style={{ top: units(height + index * band.height), height: units(band.height) }}
      aria-hidden="true"
      focusable="false"
    >
      <Band layout={layout} index={index} last={last} />
    </svg>
  )
})
