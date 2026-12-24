import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { inTurn } from './localStore.ts'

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
    const made = await client.auth.signInAnonymously()
    if (made.error) throw made.error
  }, 'account')
}
