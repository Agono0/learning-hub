/** Split from schema.ts — // ─── The moderation log (lane L9, migration 146) ──────────────────────────── */

import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'

// ─── The moderation log (lane L9, migration 146) ────────────────────────────

/** One moderator action, append-only: nothing updates or deletes a row (SOC-506). */
export const moderationLog = table(
  'moderation_log',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id').notNull(),
    actorId: text('actor_id').notNull(),
    actorRole: text('actor_role').notNull(),
    targetKind: text('target_kind').notNull(),
    targetId: text('target_id').notNull(),
    kind: text('kind').notNull(),
    reason: text('reason').notNull(),
    before: text('before'),
    after: text('after'),
    correctsId: text('corrects_id'),
    at: integer('at').notNull(),
  },
  (t) => [
    index('moderation_log_guild_idx').on(t.guildId, t.at),
    index('moderation_log_target_idx').on(t.targetId, t.at),
  ],
)
export type ModerationLogRow = typeof moderationLog.$inferSelect
