/** Split from schema.ts — // ─── Social rate limits (lane L9, migration 148) ──────────────────────────── */

import { sqliteTable as table, index, integer, primaryKey, text } from 'drizzle-orm/sqlite-core'

// ─── Social rate limits (lane L9, migration 148) ────────────────────────────

/** One counter per person per action per hour window (SOC-503). */
export const socialCounters = table(
  'social_counters',
  {
    actor: text('actor').notNull(),
    action: text('action').notNull(),
    windowStart: integer('window_start').notNull(),
    used: integer('used').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.actor, t.action, t.windowStart] })],
)
export type SocialCounterRow = typeof socialCounters.$inferSelect

/** A lift a moderator grants for 24 hours, with the reason kept (SOC-503 rule 7). */
export const socialLimitLifts = table(
  'social_limit_lifts',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id').notNull(),
    target: text('target').notNull(),
    reason: text('reason').notNull(),
    grantedBy: text('granted_by').notNull(),
    until: integer('until').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [index('social_limit_lifts_target_idx').on(t.target, t.until)],
)
export type SocialLimitLiftRow = typeof socialLimitLifts.$inferSelect
