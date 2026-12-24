/**
 * A small JSON wrapper around localStorage. Browsers may refuse to save (private mode, blocked
 * cookies, no room left). Whoever saves something here decides what happens to it then.
 */

const PREFIX = 'quiet-garden:'

/** What this browser has saved, or undefined. */
export function readSaved(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null') ?? undefined
  } catch {
    return undefined
  }
}

/** Gives false if the browser refused. */
export function trySave(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/**
 * Whether this browser saves things, but has no room left for an account. One that saves nothing at
 * all does not count: there the page says that it will not remember the visitor.
 */
export function isFull(): boolean {
  try {
    localStorage.removeItem(PREFIX + 'room')
  } catch {
    return false
  }
  const fits = trySave('room', 'x'.repeat(4000))
  localStorage.removeItem(PREFIX + 'room')
  return !fits
}

/** Calls back when another tab changes one of our keys. */
export function onExternalChange(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const listener = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(PREFIX)) callback()
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}

/** How long another tab may need to see what this one wrote. Measured: about 20 ms. */
const SETTLE_MS = 40

/**
 * Runs a change that reads something and writes it back, while no other tab does the same. Without
 * this, two tabs that change the garden in the same instant write over each other. Browsers offer
 * these locks on https and localhost only; elsewhere the change simply runs. Changes to different
 * things (`what`) do not wait for each other.
 */
export function inTurn<T>(change: () => T | Promise<T>, what = ''): Promise<T> {
  return new Promise((resolve, reject) => {
    let ran = false
    const run = async () => {
      if (ran) return
      ran = true
      try {
        resolve(await change())
      } catch (error) {
        reject(error)
      }
    }
    const locks = globalThis.navigator?.locks
    if (!locks) return void run()
    locks
      .request(PREFIX + what, async () => {
        await run()
        await new Promise((done) => setTimeout(done, SETTLE_MS))
      })
      // A browser that blocks storage may refuse the lock as well.
      .catch(run)
  })
}
