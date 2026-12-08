/** Split from schema.ts — // ─── Motivation events ────────────────────────────────────────────────────── */

import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'
import type { QuestItem, XPSource } from '@learning-hub/core/types'

// ─── Motivation events ──────────────────────────────────────────────────────

export const xpEvents = table(
  'xp_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    source: text('source').$type<XPSource>().notNull(),
    amount: integer('amount').notNull(),
    meta: text('meta', { mode: 'json' }).$type<Record<string, unknown>>(),
    /**
     * The producer's own identity for this award, when the award must happen once and no more
     * (a lesson completion, for instance). NULL on every award that may legitimately repeat.
     */
    dedupeKey: text('dedupe_key'),
    /**
     * #8276: whose XP this row is. NULL is the install's own total - every row written before 813
     * and every award from a path that has not been given a seat yet. Never a wildcard.
     */
    ownerId: text('owner_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('xp_created_idx').on(t.createdAt),
    // Partial on purpose: only awards that carry a key are deduplicated, so the dynamic sources
    // (boss bounties, per-row quest rewards, review composites) keep appending exactly as before.
    // #8276 split the key per seat, the shape 780/782/783/787/804-807 use: SQLite treats every NULL
    // as distinct, so a single index over the pair would stop constraining the install's own rows.
    uniqueIndex('xp_events_dedupe_install_uq')
      .on(t.source, t.dedupeKey)
      .where(sql`"dedupe_key" IS NOT NULL AND "owner_id" IS NULL`),
    uniqueIndex('xp_events_dedupe_owner_uq')
      .on(t.ownerId, t.source, t.dedupeKey)
      .where(sql`"dedupe_key" IS NOT NULL AND "owner_id" IS NOT NULL`),
    index('xp_events_owner_idx').on(t.ownerId, t.createdAt),
  ],
)

/** Daily gamified quest list (one row per day, XP reward on completion). */
export const quests = table(
  'quests',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    date: text('date').notNull(), // YYYY-MM-DD
    items: text('items', { mode: 'json' }).$type<QuestItem[]>().notNull(),
    completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
    xpReward: integer('xp_reward').notNull().default(50),
  },
  (t) => [uniqueIndex('quests_date_idx').on(t.date)],
)

/**
 * Streak state: current/best days, freezes and the weekend amulet.
 *
 * #8276's sibling (814): one row per seat. `learner_id` NULL is the install's own row, the single row
 * this table held before the column, and never a wildcard.
 */
export const streaks = table('streaks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  learnerId: text('learner_id'),
  current: integer('current').notNull().default(0),
  best: integer('best').notNull().default(0),
  lastActiveDate: text('last_active_date'), // YYYY-MM-DD
  freezes: integer('freezes').notNull().default(2),
  weekendAmulet: integer('weekend_amulet', { mode: 'boolean' }).notNull().default(false),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
}, (t) => [
  // One row per seat. The install's own half gets no index on purpose: a unique index over a nullable
  // column constrains no NULLs, and this table has no non-null discriminator to split on.
  uniqueIndex('streaks_learner_uq')
    .on(t.learnerId)
    .where(sql`"learner_id" IS NOT NULL`),
])
