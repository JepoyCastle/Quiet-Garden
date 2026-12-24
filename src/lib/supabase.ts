import { createClient, type SupabaseClient } from '@supabase/supabase-js'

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

/** The visitor's line to the garden. It has an account once they have planted something. */
export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey, { auth: { detectSessionInUrl } }) : null

/**
 * The keeper signs in on a line of their own. On the same one, their account would push out the
 * visitor's account of this browser, and the plants that belong to it would be lost to them.
 */
export const keeperLine: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: { detectSessionInUrl, storageKey: 'quiet-garden-keeper' },
      })
    : null

export function isSupabaseConfigured(): boolean {
  return supabase !== null
}
