/**
 * Per-actor preferences (the settings a person carries between their own devices, whatever their
 * seat): theme, haptics and the collapsed sidebar groups.
 *
 * `user_settings` is one install-wide row - the owner's - and it holds the AI key, so a member
 * session could never read or write it. These three settings belong to a person rather than to the
 * install, so they live here: one row per actor and setting id, the value as the settings shell
 * encodes it, and the time it was written.
 *
 * The ids are the settings shell's own (`theme`, `hapticsEnabled`, `sidebarCollapsedGroups`), not
 * the registry's: the registry's scope decides what syncs through SET-2, and these three are read
 * and written by `/api/preferences` for every actor.
 */
import { integer, primaryKey, sqliteTable as table, text } from 'drizzle-orm/sqlite-core'

export const actorPreferences = table(
  'actor_preferences',
  {
    actorId: text('actor_id').notNull(),
    key: text('key').notNull(),
    value: text('value').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.actorId, t.key] })],
)

export type ActorPreferenceRow = typeof actorPreferences.$inferSelect
