import { keeperLine } from './supabase.ts'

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

export async function signInKeeper(email: string, password: string): Promise<KeeperSignIn> {
  if (!keeperLine) return 'not-reached'
  const { error } = await keeperLine.auth.signInWithPassword({ email: email.trim(), password })
  if (error) return error.code === 'invalid_credentials' ? 'no-match' : 'not-reached'

  const { data: isKeeper, error: unanswered } = await keeperLine.rpc('is_keeper')
  if (isKeeper === true) return 'welcome'
  await signOutKeeper()
  return unanswered ? 'not-reached' : 'not-the-keeper'
}

/** Only in this browser. Works without a connection too. */
export async function signOutKeeper(): Promise<void> {
  await keeperLine?.auth.signOut({ scope: 'local' })
}

/** Every tag in the garden, or null if nobody is signed in here as the keeper. */
export async function readTags(): Promise<KeeperTag[] | null> {
  if (!keeperLine) return null
  const { data } = await keeperLine.auth.getSession()
  if (!data.session) return null
  const { data: tags, error } = await keeperLine.rpc('keeper_tags')
  if (error?.code === NOT_THE_KEEPER) return null
  if (error) throw error
  return Array.isArray(tags) ? (tags as KeeperTag[]) : null
}
