/**
 * Per-actor preferences: theme, haptics and the collapsed sidebar groups (migration 749).
 *
 * One row per actor and setting id. The ids are the settings shell's own, and the values are stored
 * as the shell encodes them (`'dark'`, `'true'`, a JSON array), so a read here hands the caller
 * exactly what was written and the route does the validating.
 *
 * Nothing in this file branches on who the actor is: the owner's three settings live in the same
 * table as a member's, which is the point of the table. `user_settings` keeps its columns until the
 * read-through has been verified in production; nothing here reads them.
 */
import { and, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { actorPreferences } from '../schema'
import { withTransaction } from '../transaction'

/** The setting ids this table holds. Anything else is refused before it reaches storage. */
export const ACTOR_PREFERENCE_KEYS = [
  'theme',
  'hapticsEnabled',
  'sidebarCollapsedGroups',
  /**
   * How many versions one vault item keeps (ENC-1079 rule 7). It lives here, beside the other
   * per-actor settings, because the count is enforced where the versions are stored: a route that
   * read the count from a request body would let a client keep any number it liked by asking.
   * `packages/db/src/repos/vault-versions.ts` owns the clamp and the refusal that says why.
   */
  'vault.history.limit',
] as const

export type ActorPreferenceKey = (typeof ACTOR_PREFERENCE_KEYS)[number]

export function isActorPreferenceKey(key: string): key is ActorPreferenceKey {
  return (ACTOR_PREFERENCE_KEYS as readonly string[]).includes(key)
}

/** Every stored preference of one actor, as key to the raw string that was written. */
export function readActorPreferences(
  actorId: string,
  opts: { db?: LearningHubDB } = {},
): Partial<Record<ActorPreferenceKey, string>> {
  const db = opts.db ?? getDb()
  const out: Partial<Record<ActorPreferenceKey, string>> = {}
  for (const row of db
    .select()
    .from(actorPreferences)
    .where(eq(actorPreferences.actorId, actorId))
    .all()) {
    if (isActorPreferenceKey(row.key)) out[row.key] = row.value
  }
  return out
}

/**
 * One actor's value for one setting, or undefined when it was never written. The caller answers the
 * default; this never invents one, so a stored value and a default cannot be confused.
 */
export function readActorPreference(
  actorId: string,
  key: ActorPreferenceKey,
  opts: { db?: LearningHubDB } = {},
): string | undefined {
  return readActorPreferences(actorId, opts)[key]
}

/** Writes each preference over the row for its key. All of them land or none. */
export function writeActorPreferences(
  actorId: string,
  values: Partial<Record<ActorPreferenceKey, string>>,
  opts: { db?: LearningHubDB; now?: number } = {},
): void {
  const db = opts.db ?? getDb()
  const updatedAt = opts.now ?? Date.now()
  withTransaction((tx) => {
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined) continue
      ;(tx as unknown as LearningHubDB)
        .insert(actorPreferences)
        .values({ actorId, key, value, updatedAt })
        .onConflictDoUpdate({
          target: [actorPreferences.actorId, actorPreferences.key],
          set: { value, updatedAt },
        })
        .run()
    }
  }, db)
}

/** Removes one actor's rows, for an account that is being deleted. */
export function clearActorPreferences(actorId: string, opts: { db?: LearningHubDB } = {}): void {
  const db = opts.db ?? getDb()
  db.delete(actorPreferences)
    .where(and(eq(actorPreferences.actorId, actorId)))
    .run()
}

/** The three settings read back into the shapes the shell and the settings page use. */
export interface ActorPreferenceValues {
  theme: string
  hapticsEnabled: boolean
  sidebarCollapsedGroups: string[] | null
}

/** What a person who has never set them gets, the same defaults the shell falls back to. */
export const ACTOR_PREFERENCE_DEFAULTS: ActorPreferenceValues = {
  theme: 'dark',
  hapticsEnabled: true,
  sidebarCollapsedGroups: null,
}

/**
 * One actor's three settings, with a value that is missing or unreadable answered by the default
 * rather than by an error: a stored string this build no longer accepts (an old theme name, a
 * hand-edited row) must not stop the shell from painting.
 */
export function actorPreferenceValues(
  actorId: string,
  opts: { db?: LearningHubDB } = {},
): ActorPreferenceValues {
  const stored = readActorPreferences(actorId, opts)
  const theme =
    stored.theme === 'light' || stored.theme === 'system' || stored.theme === 'e-ink'
      ? stored.theme
      : ACTOR_PREFERENCE_DEFAULTS.theme
  const hapticsEnabled =
    stored.hapticsEnabled === undefined
      ? ACTOR_PREFERENCE_DEFAULTS.hapticsEnabled
      : stored.hapticsEnabled === 'true'
  let groups = ACTOR_PREFERENCE_DEFAULTS.sidebarCollapsedGroups
  if (stored.sidebarCollapsedGroups !== undefined) {
    try {
      const parsed = JSON.parse(stored.sidebarCollapsedGroups) as unknown
      groups =
        Array.isArray(parsed) && parsed.every((x) => typeof x === 'string')
          ? (parsed as string[])
          : null
    } catch {
      groups = null
    }
  }
  return { theme, hapticsEnabled, sidebarCollapsedGroups: groups }
}
