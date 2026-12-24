import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { inTurn, isFull } from './localStore.ts'

/**
 * Whether somebody is signed in on this line. Rejects if there is an account that cannot be reached
 * just now. The library calls that "nobody" too, but whoever believed it would show visitors their
 * own plants as somebody else's, or make them a second account that does not own the same plants.
 */
export async function isSignedIn(client: SupabaseClient): Promise<boolean> {
  const { data, error } = await client.auth.getSession()
  if (isAuthRetryableFetchError(error)) throw error
  return data.session !== null
}

/**
 * For when a line is signed in and still turned away. The clock of this device was ahead then, and
 * has been put right since, so the sign-in looks good for longer than it is. This gets a new one
 * for the next try.
 */
export async function renewIfTurnedAway(client: SupabaseClient, status: number): Promise<void> {
  if (status === 401) await client.auth.refreshSession()
}

/** This browser has no room left to save an account. */
export class NoRoomError extends Error {}

/**
 * Gives this browser an account of its own if it has none yet. Nobody sees or types anything: it is
 * an anonymous sign-in, and it is what lets the database tell whose plant is whose. Only called
 * when someone plants or gets an old plant back, so that people who just look around need none.
 *
 * Tabs wait for each other here. Two that signed in at the same moment would each get an account,
 * and whatever was planted with the one that is not kept would belong to nobody.
 */
export function signInVisitor(client: SupabaseClient): Promise<void> {
  return inTurn(async () => {
    if (await isSignedIn(client)) return
    // Whatever belongs to an account that is not saved belongs to nobody once the page is closed.
    if (isFull()) throw new NoRoomError()
    const made = await client.auth.signInAnonymously()
    if (made.error) throw made.error
  }, 'account')
}
