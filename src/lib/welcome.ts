import { readSaved, trySave } from './localStore.ts'

export type WelcomePhase = 'splash' | 'tutorial' | 'done'

const WELCOME_KEY = 'welcome'

export function loadWelcome(): WelcomePhase {
  const saved = readSaved(WELCOME_KEY)
  if (saved === 'tutorial' || saved === 'done') return saved
  return 'splash'
}

export function saveWelcome(phase: WelcomePhase): void {
  trySave(WELCOME_KEY, phase)
}
