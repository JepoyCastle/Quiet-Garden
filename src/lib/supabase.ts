import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { carefulFetch } from './carefulFetch.ts'

/**
 * The shared garden lives in Supabase when both keys are present. Without them the app
 * keeps using localStorage, so a checkout still runs with no project and no network.
 */
const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
// Publishable keys and legacy anon keys both belong here. Never a secret key.
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''

/**
 * Never take a sign-in from the address bar. A link that carries somebody else's account would
 * make a visitor plant, and write notes, under that account.
 */
const detectSessionInUrl = false

/**
 * Where the browser saves the two accounts. Never rename the first one: whoever has planted
 * something would lose touch with it. It is not the usual name, because the page did take a
 * sign-in from the address bar before visitors had accounts, and may have left one there.
 */
const VISITOR_KEY = 'quiet-garden-visitor'
export const KEEPER_KEY = 'quiet-garden-keeper'

/** The visitor's line to the garden. It has an account once they have planted something. */
export const supabase: SupabaseClient | null = openLine(VISITOR_KEY)

/**
 * The keeper signs in on a line of their own. On the same one, their account would push out the
 * visitor's account of this browser, and the plants that belong to it would be lost to them.
 */
export const keeperLine: SupabaseClient | null = openLine(KEEPER_KEY)

function openLine(storageKey: string): SupabaseClient | null {
  if (!url || !anonKey) return null
  return createClient(url, anonKey, {
    auth: {
      detectSessionInUrl,
      storageKey,
      // The keeper can simply sign in again, so there the library may do without.
      storage: storageKey === VISITOR_KEY ? readableStorage() : undefined,
    },
    global: { fetch: carefulFetch },
  })
}

/**
 * Left to itself, the library tries out whether the browser saves things. If there happens to be no
 * room, it does not look at the saved account either and goes on without. So it gets the storage
 * from here, unless the browser keeps that shut.
 */
function readableStorage(): Storage | undefined {
  try {
    localStorage.getItem(VISITOR_KEY)
    return localStorage
  } catch {
    return undefined
  }
}

export function isSupabaseConfigured(): boolean {
  return supabase !== null
}
