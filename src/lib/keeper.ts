import { isSignedIn, renewIfTurnedAway } from './account.ts'
import { KEEPER_KEY, keeperLine } from './supabase.ts'

/**
 * The keeper may read every note and name. They sign in with a real account, and the database
 * decides: it only hands the tags to accounts that are listed in its `keepers` table.
 */
export type KeeperSignIn = 'welcome' | 'no-match' | 'not-the-keeper' | 'not-reached'

/** What is written on one tag, for the keeper's eyes. */
export interface KeeperTag {
  id: string
  owner_name: string
  note: string
  last_watered_by_name: string | null
  watered_by_me: boolean
}

const NOT_THE_KEEPER = 'QG003'

/** The last signing out, which may still be under way. */
let goodbye: Promise<unknown> = Promise.resolve()

export async function signInKeeper(email: string, password: string): Promise<KeeperSignIn> {
  if (!keeperLine) return 'not-reached'
  // It would end this sign-in instead of the one it was meant for.
  await goodbye
  const { error } = await keeperLine.auth.signInWithPassword({ email: email.trim(), password })
  if (error) return error.code === 'invalid_credentials' ? 'no-match' : 'not-reached'

  const { data: isKeeper, error: unanswered } = await keeperLine.rpc('is_keeper')
  if (isKeeper === true) return 'welcome'
  await signOutKeeper()
  return unanswered ? 'not-reached' : 'not-the-keeper'
}

/** How long signing out may try to tell the server about it. */
const GOODBYE_MS = 1000

/** Only in this browser. Works without a connection too. */
export async function signOutKeeper(): Promise<void> {
  if (!keeperLine) return
  goodbye = keeperLine.auth.signOut({ scope: 'local' }).catch(() => {})
  await Promise.race([goodbye, new Promise((done) => setTimeout(done, GOODBYE_MS))])
  // On a bad connection the library first tries for half a minute to renew the sign-in it is about
  // to end. Until then whoever opens the page next would still be the keeper.
  try {
    localStorage.removeItem(KEEPER_KEY)
  } catch {
    // This browser does not save anything, so there is nothing left to forget.
  }
}

/** Calls back when the keeper has signed out in another tab. */
export function onKeeperLeft(callback: () => void): () => void {
  if (!keeperLine || typeof window === 'undefined') return () => {}
  const listener = (event: StorageEvent) => {
    // No key at all means that everything was cleared.
    if (event.key === null || (event.key === KEEPER_KEY && event.newValue === null)) callback()
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}

/** Every tag in the garden, or null if nobody is signed in here as the keeper. */
export async function readTags(): Promise<KeeperTag[] | null> {
  if (!keeperLine || !(await isSignedIn(keeperLine))) return null
  const { data: tags, error, status } = await keeperLine.rpc('keeper_tags')
  if (error?.code === NOT_THE_KEEPER) return null
  await renewIfTurnedAway(keeperLine, status)
  if (error) throw error
  return Array.isArray(tags) ? (tags as KeeperTag[]) : null
}
