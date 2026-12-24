import { seededRandom } from './shapes.ts'

/** Sideways drift for every unit a drop falls. */
const SLANT = 0.13
const MAX_PIXEL_RATIO = 2
const RIPPLE_SECONDS = 0.8

/** Far to near: how many drops for every 10,000 square pixels, and how they look. */
const DEPTHS = [
  { density: 3.2, length: 14, width: 1, speed: 430, alpha: 0.34, ripple: 0 },
  { density: 1.5, length: 25, width: 1.25, speed: 580, alpha: 0.46, ripple: 6 },
  { density: 0.55, length: 40, width: 1.6, speed: 740, alpha: 0.56, ripple: 10 },
] as const

interface Drop {
  depth: number
  x: number
  y: number
  /** Where on the ground this drop lands. */
  landing: number
}

interface Ripple {
  x: number
  y: number
  age: number
  reach: number
}

/** The state of a shower. It outlives a pause, so rain that is fading out keeps falling. */
export interface Shower {
  drops: Drop[]
  ripples: Ripple[]
  width: number
  height: number
}

export function createShower(): Shower {
  return { drops: [], ripples: [], width: 0, height: 0 }
}

function release(drop: Drop, shower: Shower): void {
  drop.landing = Math.random() * (shower.height + 40)
  drop.x = Math.random() * (shower.width + 160) - 120
  drop.y = drop.landing - 220 - Math.random() * 420
}

function fitCanvas(canvas: HTMLCanvasElement, shower: Shower): CanvasRenderingContext2D | null {
  const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
  shower.width = canvas.clientWidth
  shower.height = canvas.clientHeight
  canvas.width = Math.round(shower.width * ratio)
  canvas.height = Math.round(shower.height * ratio)
  const context = canvas.getContext('2d')
  context?.setTransform(ratio, 0, 0, ratio, 0, 0)
  return context
}

function fillWithDrops(shower: Shower): void {
  const area = (shower.width * shower.height) / 10_000
  shower.drops = DEPTHS.flatMap(({ density }, depth) =>
    Array.from({ length: Math.round(area * density) }, () => {
      const drop: Drop = { depth, x: 0, y: 0, landing: 0 }
      release(drop, shower)
      drop.y += Math.random() * (drop.landing - drop.y)
      return drop
    }),
  )
}

function advance(shower: Shower, seconds: number): void {
  for (const drop of shower.drops) {
    const depth = DEPTHS[drop.depth]
    if (!depth) continue
    const fall = depth.speed * seconds
    drop.y += fall
    drop.x += fall * SLANT
    if (drop.y < drop.landing) continue
    if (depth.ripple > 0) {
      const reach = depth.ripple * (0.7 + Math.random() * 0.6)
      shower.ripples.push({ x: drop.x, y: drop.landing, age: 0, reach })
    }
    release(drop, shower)
  }
  for (const ripple of shower.ripples) ripple.age += seconds / RIPPLE_SECONDS
  shower.ripples = shower.ripples.filter((ripple) => ripple.age < 1)
}

function paint(context: CanvasRenderingContext2D, shower: Shower): void {
  context.clearRect(0, 0, shower.width, shower.height)
  context.lineCap = 'round'
  DEPTHS.forEach((depth, index) => {
    const own = shower.drops.filter((drop) => drop.depth === index)
    // A fainter tail behind a brighter tip reads softer than one even line.
    for (const [from, to, strength] of [[1, 0.45, 0.5], [0.45, 0, 1]] as const) {
      context.beginPath()
      for (const { x, y } of own) {
        context.moveTo(x - depth.length * from * SLANT, y - depth.length * from)
        context.lineTo(x - depth.length * to * SLANT, y - depth.length * to)
      }
      context.lineWidth = depth.width
      context.strokeStyle = `rgb(236 244 246 / ${depth.alpha * strength})`
      context.stroke()
    }
  })
  context.lineWidth = 1
  for (const { x, y, age, reach } of shower.ripples) {
    const radius = 1.5 + reach * Math.sqrt(age)
    context.beginPath()
    context.ellipse(x, y, radius, radius * 0.5, 0, 0, Math.PI * 2)
    context.strokeStyle = `rgb(236 244 246 / ${0.5 * (1 - age) ** 1.4})`
    context.stroke()
  }
}

export function clearShower(canvas: HTMLCanvasElement, shower: Shower): void {
  shower.drops = []
  shower.ripples = []
  canvas.width = 0
  canvas.height = 0
}

/** Runs the shower until the returned function is called. Rests while the tab is hidden. */
export function playShower(canvas: HTMLCanvasElement, shower: Shower): () => void {
  let context: CanvasRenderingContext2D | null = null
  let frame = 0
  let last: number | null = null

  const draw = (time: number) => {
    const seconds = last === null ? 0 : Math.min(0.05, (time - last) / 1000)
    last = time
    advance(shower, seconds)
    if (context) paint(context, shower)
    frame = requestAnimationFrame(draw)
  }
  const pause = () => {
    cancelAnimationFrame(frame)
    last = null
  }
  const followVisibility = () => {
    pause()
    if (!document.hidden) frame = requestAnimationFrame(draw)
  }
  const observer = new ResizeObserver(() => {
    const sameSize = canvas.clientWidth === shower.width && canvas.clientHeight === shower.height
    if (context && sameSize) return
    context = fitCanvas(canvas, shower)
    if (!sameSize || shower.drops.length === 0) fillWithDrops(shower)
    if (context) paint(context, shower)
  })

  observer.observe(canvas)
  document.addEventListener('visibilitychange', followVisibility)
  followVisibility()
  return () => {
    pause()
    observer.disconnect()
    document.removeEventListener('visibilitychange', followVisibility)
  }
}

/** One still, faint veil of streaks, for people who prefer less motion. */
export function drawStillShower(canvas: HTMLCanvasElement, shower: Shower): () => void {
  const observer = new ResizeObserver(() => {
    const context = fitCanvas(canvas, shower)
    if (!context) return
    const random = seededRandom(71)
    fillWithDrops(shower)
    for (const drop of shower.drops) {
      drop.x = random() * shower.width
      drop.y = random() * shower.height
    }
    context.globalAlpha = 0.6
    paint(context, shower)
  })
  observer.observe(canvas)
  return () => observer.disconnect()
}
