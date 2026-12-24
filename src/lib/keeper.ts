import { readSaved, trySave } from './localStore.ts'

/**
 * SHA-256 of the keeper password. The password itself is not stored in the app.
 * Anyone can still read notes from the network without a real sign-in, so this only
 * unlocks the keeper view in this browser.
 */
const KEEPER_HASH = 'df1cd0df4f3e7cb86919300f87176c03969851424cff560bb67a72dd0841cb35'
const KEEPER_KEY = 'keeper'

export function loadKeeper(): boolean {
  return readSaved(KEEPER_KEY) === true
}

export function saveKeeper(unlocked: boolean): void {
  trySave(KEEPER_KEY, unlocked)
}

export async function passwordMatches(password: string): Promise<boolean> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password))
  const hex = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return hex === KEEPER_HASH
}
