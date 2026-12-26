import { useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { describePlant } from '../lib/gardenRules.ts'
import type { PlantView } from '../lib/gardenRules.ts'
import { PLANT_CATALOG, stageLabel } from '../lib/plantCatalog.ts'
import type { Plant, PlantMood, PlantType } from '../lib/types.ts'
import { containerFor } from './plants/containers/index.ts'
import type { Container } from './plants/containers/index.ts'
import { NET_CUP_JAR } from './plants/containers/vegetables.tsx'
import { PlantSprite } from './PlantSprite.tsx'
import { Splash } from './plants/Splash.tsx'
import { topOf } from './plants/stature.ts'
import { Flurry, hasFlurry } from './wildlife/Flurry.tsx'
import { JarBubbles } from './wildlife/JarBubbles.tsx'
import './PlantNode.css'

export interface PlantNodeProps {
  plant: Plant
  view: PlantView
  isMine: boolean
  /** True when this visitor may know that the tag has a message. */
  showNote: boolean
  /** True when this visitor may read the name on the tag. */
  showName: boolean
  /** Number of times this plant was watered by hand; a change replays the splash. */
  splashCount: number
  /** True while this plant's panel is open. */
  selected: boolean
  /** False while it is far outside the window: still there for the keyboard, but not painted. */
  drawn: boolean
  onSelect: (plantId: string) => void
}

const MOOD_WORDS: Record<PlantMood, string | null> = {
  fresh: 'bright with dew',
  settled: null,
  dormant: 'asleep',
}

/** Names longer than this get slightly smaller lettering so they still fit the tag. */
const LONG_NAME = 12

function describe(
  plant: Plant,
  view: PlantView,
  isMine: boolean,
  showNote: boolean,
  showName: boolean,
): string {
  return [
    describePlant(plant, showName),
    stageLabel(plant.type, view.stage).toLowerCase(),
    MOOD_WORDS[view.mood],
    showNote && plant.note ? 'has a note' : null,
    isMine ? 'yours' : null,
  ]
    .filter((part) => part !== null)
    .join(', ')
}

/** The empty air above the plant, which should not catch a tap meant for the soil behind it. */
function clearAbove({ type, zoneId }: Plant, { stage }: PlantView): string {
  // The sheet is 200 units wide, so 2 units are one --part. Something to tap on always remains.
  const parts = Math.max(0, Math.min(62, topOf(type, stage, zoneId) / 2 - 4))
  return `calc(var(--part) * ${parts})`
}

/**
 * Counts splashes since this plant was last out of sight, so old waterings do not replay on load
 * or when someone scrolls back to it.
 */
function useNewSplashes(splashCount: number, drawn: boolean): number {
  const [seen, setSeen] = useState(splashCount)
  if (splashCount < seen || (!drawn && splashCount > seen)) setSeen(splashCount)
  return Math.max(0, splashCount - seen)
}

/** The plant wobbles in its pot, on top of the sway it always has. Trees are stiffer. */
function wiggle(body: Element, type: PlantType, mood: PlantMood) {
  const reach = PLANT_CATALOG[type].group === 'Fruits & Trees' ? 2 : 3.4
  const swing = mood === 'dormant' ? reach * 0.45 : reach
  body.animate(
    [0, -1, 0.75, -0.45, 0.2, 0].map((part) => ({ rotate: `${(part * swing).toFixed(2)}deg` })),
    { duration: mood === 'dormant' ? 1800 : 1200, easing: 'ease-in-out' },
  )
}

/** Touching a plant makes it wiggle, and shakes a few petals out of flowers and trees. */
function useTouch(plant: Plant, view: PlantView, drawn: boolean) {
  const art = useRef<HTMLSpanElement>(null)
  const [flurry, setFlurry] = useState<{ id: number; crown: number } | null>(null)
  // What was still falling when the plant went out of sight has landed by the time it is back.
  if (!drawn && flurry) setFlurry(null)

  function touch() {
    const body = art.current?.querySelector('.plant-body')
    if (!art.current || !body || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    wiggle(body, plant.type, view.mood)
    if (!hasFlurry(plant.type, view.stage)) return
    const [sheet, crown] = [art.current.getBoundingClientRect(), body.getBoundingClientRect()]
    const top = ((crown.top + crown.height * 0.26 - sheet.top) / sheet.height) * 240
    setFlurry((before) => ({ id: (before?.id ?? 0) + 1, crown: Math.round(top) }))
  }

  return { art, flurry, touch, clear: () => setFlurry(null) }
}

/** A plant standing in the garden: art, owner's wooden tag, and the "yours" marker. */
export function PlantNode({
  plant,
  view,
  isMine,
  showNote,
  showName,
  splashCount,
  selected,
  drawn,
  onSelect,
}: PlantNodeProps) {
  const newSplashes = useNewSplashes(splashCount, drawn)
  const { art, flurry, touch, clear } = useTouch(plant, view, drawn)
  const container = containerFor(plant.type, plant.zoneId)
  return (
    <button
      type="button"
      className="plant-node"
      data-afloat={container.floats}
      style={{ '--clear': clearAbove(plant, view) } as CSSProperties}
      data-selected={selected || undefined}
      aria-label={describe(plant, view, isMine, showNote, showName)}
      onClick={() => {
        touch()
        onSelect(plant.id)
      }}
    >
      {drawn && (
        <span className="plant-node-sheet">
          <GroundGlow />
          <span ref={art} className="plant-node-art absolute inset-0 block">
            <PlantSprite
              type={plant.type}
              stage={view.stage}
              zone={plant.zoneId}
              isDormant={view.mood === 'dormant'}
              isFresh={view.mood === 'fresh'}
              className="size-full"
            />
            {/* Every other jar will do: a few bubbles, not a whole kitchen on the boil. */}
            {container === NET_CUP_JAR && plant.slotIndex % 2 === 0 && (
              <JarBubbles slot={plant.slotIndex} />
            )}
            <Twine twine={container.twine} />
            {newSplashes > 0 && (
              <Splash
                key={`splash-${splashCount}`}
                type={plant.type}
                stage={view.stage}
                zone={plant.zoneId}
                className="absolute inset-0 size-full"
              />
            )}
            {flurry && (
              <Flurry
                key={`flurry-${flurry.id}`}
                type={plant.type}
                stage={view.stage}
                mood={view.mood}
                crown={flurry.crown}
                onGone={clear}
              />
            )}
          </span>
          <Tag
            name={showName ? plant.ownerName : PLANT_CATALOG[plant.type].label}
            hasNote={showNote && plant.note !== ''}
            isMine={isMine}
          />
        </span>
      )}
    </button>
  )
}

function GroundGlow() {
  return (
    <svg
      viewBox="0 0 200 240"
      className="plant-node-glow absolute inset-0 size-full overflow-visible"
      aria-hidden="true"
      fill="#fdf6dc"
    >
      <ellipse cx="100" cy="230" rx="102" ry="29" opacity="0.12" />
      <ellipse cx="100" cy="230" rx="96" ry="26.5" opacity="0.15" />
      <ellipse cx="100" cy="230" rx="90" ry="24" opacity="0.18" />
      <ellipse cx="100" cy="230" rx="84" ry="21.5" opacity="0.2" />
      <ellipse cx="100" cy="230" rx="77" ry="19" opacity="0.25" />
    </svg>
  )
}

/** The twine that ties the tag to the pot. */
function Twine({ twine }: Pick<Container, 'twine'>) {
  if (!twine) return null
  const { left, right, y, sag } = twine
  const low = y + sag * 0.72
  return (
    <svg
      viewBox="0 0 200 240"
      className="absolute inset-0 size-full"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
    >
      <g stroke="#5f4836" strokeWidth="2.6">
        <path d={`M${left} ${y}Q100 ${y + sag * 1.5} ${right} ${y}`} />
        <path d={`M97 ${low}L88 226M103 ${low}L112 226`} />
      </g>
      <g stroke="#d9bd94" strokeWidth="1.5">
        <path d={`M${left} ${y - 0.4}Q100 ${y + sag * 1.5 - 0.4} ${right} ${y - 0.4}`} />
        <path d={`M97 ${low}L88 226M103 ${low}L112 226`} />
      </g>
    </svg>
  )
}

function Tag({ name, hasNote, isMine }: { name: string; hasNote: boolean; isMine: boolean }) {
  return (
    <span className="plant-tag absolute block w-max" data-mine={isMine || undefined}>
      <svg
        viewBox="0 0 100 30"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
        aria-hidden="true"
      >
        <path d="M2.5 4L30 3L64 4.4L98.5 3L99.5 14L98.3 29L61 30.5L33 29.6L2 31L1 17Z" fill="#24382b" opacity="0.28" transform="translate(1 2)" />
        <path d="M2 2L31 1L64 2L98 0.8L99.2 14L98 27.5L61 28.8L33 28L1.8 29.2L0.8 15Z" className="plant-tag-wood" vectorEffect="non-scaling-stroke" />
        <path d="M1.2 20L40 21L70 19.6L98.8 21L98 27.5L61 28.8L33 28L1.8 29.2Z" className="plant-tag-wood-shade" />
        <path d="M6 7L38 6.2L60 7.2L38 7.6ZM52 23.6L78 23L94 24L78 24.4ZM12 16.2L30 15.6L42 16.4L30 17Z" className="plant-tag-grain" />
      </svg>
      <span
        className="plant-tag-name relative flex items-center font-hand text-pine"
        data-long={name.length > LONG_NAME || undefined}
        data-tied={isMine || undefined}
      >
        <span className="truncate">{name}</span>
        {hasNote && <NoteMark />}
      </span>
      {isMine && <Ribbon />}
    </span>
  )
}

/** Two pencilled lines: there is something written on the back. */
function NoteMark() {
  return (
    <svg viewBox="0 0 20 16" className="plant-tag-mark h-[0.72em] w-[0.9em] shrink-0" aria-hidden="true">
      <path
        d="M1.5 5.5C3.5 2 5 2.5 5.5 5C6 7 8 6.5 9 4.5C10 2.5 12 3 12.5 5C13 6.5 15.5 6 18 3.5M2 12.5C4 10 5.5 10.5 6.5 12C7.5 13.5 9.5 12.5 13 11"
        fill="none"
        stroke="#6b5042"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** A bow on the corner of the tag marks your own plants. */
function Ribbon() {
  return (
    <svg
      viewBox="0 0 34 32"
      className="plant-tag-ribbon"
      aria-hidden="true"
    >
      <path d="M15 14C11 19 9 24 5 30L11 28.5L14 31.5C16 25 17.5 20 18 15Z" fill="#796d99" />
      <path d="M17 14C20 19 23 23 28 28L22 28L20 32C17 26 15.5 20 15 15Z" fill="#988bb6" />
      <path d="M16 12C11 4 5 1 2 4C-0.5 8 3 16 6 17C9 17.5 13 15 16 12Z" fill="#988bb6" />
      <path d="M16 12C11 9 7 8 4 10C4 13 5 16 6 17C9 17.5 13 15 16 12Z" fill="#796d99" />
      <path d="M17 12C21 4 28 1 31 3.5C34 7 31 15 28 16.5C24 17.5 20 15 17 12Z" fill="#b9aed0" />
      <path d="M17 12C22 9.5 27 8.5 31 10C30.5 13 29.5 15.5 28 16.5C24 17.5 20 15 17 12Z" fill="#988bb6" />
      <path d="M13 9.5C15 8 18.5 8 20 10C21 12.5 20 15.5 18 16.5C15.5 17 13 16 12.5 13.5Z" fill="#796d99" />
    </svg>
  )
}
