/** Split from schema.ts — // ─── Mental rotation attempts (spec 45, migration 130) ────────────────────── */

import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'

// ─── Mental rotation attempts (spec 45, migration 130) ──────────────────────

/** One answered mental rotation trial. Append only and device-local (sync.ts SKIP_TABLES). */
export const spatialAttempts = table(
  'spatial_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    trialId: text('trial_id').notNull(),
    userResponseCongruent: integer('user_response_congruent', { mode: 'boolean' }).notNull(),
    isCorrect: integer('is_correct', { mode: 'boolean' }).notNull(),
    reactionTimeMs: integer('reaction_time_ms').notNull(),
    angularDisparityDeg: integer('angular_disparity_deg').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('spatial_attempts_created_idx').on(t.createdAt)],
)
export type SpatialAttemptRow = typeof spatialAttempts.$inferSelect
