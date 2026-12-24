import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * The shared garden lives in Supabase when both keys are present. Without them the app
 * keeps using localStorage, so a checkout still runs with no project and no network.
 */
const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
// Publishable keys and legacy anon keys both belong here. Never a secret key.
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''

export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null


export function isSupabaseConfigured(): boolean {
  return supabase !== null
}
