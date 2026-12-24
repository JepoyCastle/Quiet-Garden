import type { SupabaseClient } from '@supabase/supabase-js'
import { inTurn } from './localStore.ts'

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
    const { data, error } = await client.auth.getSession()
    if (data.session) return
    // There is an account, but it could not be reached. A new one would not own the same plants.
    if (error) throw error
    const made = await client.auth.signInAnonymously()
    if (made.error) throw made.error
  }, 'account')
}
