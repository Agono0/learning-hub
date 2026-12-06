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
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('xp_created_idx').on(t.createdAt),
    // Partial on purpose: only awards that carry a key are deduplicated, so the dynamic sources
    // (boss bounties, per-row quest rewards, review composites) keep appending exactly as before.
    uniqueIndex('xp_events_dedupe_idx')
      .on(t.source, t.dedupeKey)
      .where(sql`${t.dedupeKey} is not null`),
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

/** Single-row streak state: current/best days, freezes and the weekend amulet. */
export const streaks = table('streaks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  current: integer('current').notNull().default(0),
  best: integer('best').notNull().default(0),
  lastActiveDate: text('last_active_date'), // YYYY-MM-DD
  freezes: integer('freezes').notNull().default(2),
  weekendAmulet: integer('weekend_amulet', { mode: 'boolean' }).notNull().default(false),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})
