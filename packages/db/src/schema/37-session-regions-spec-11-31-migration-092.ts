/** Split from schema.ts — // ─── Session regions (spec 11.31, migration 092) ──────────────────────────── */

import { sqliteTable as table, index, real, text } from 'drizzle-orm/sqlite-core'

// ─── Session regions (spec 11.31, migration 092) ────────────────────────────

/**
 * The coarse region a session last ran in (PRM-352 rule 1). One row per session, so a change is
 * judged against the previous label rather than against a history nobody needs. The point is kept
 * only to judge distance, and the row is dropped after thirty days (rule 5).
 */
export const sessionRegions = table(
  'session_regions',
  {
    sessionId: text('session_id').primaryKey(),
    region: text('region').notNull(),
    lat: real('lat').notNull(),
    lon: real('lon').notNull(),
    seenAt: text('seen_at').notNull(),
    confirmedAt: text('confirmed_at'),
  },
  (t) => [index('session_regions_seen_idx').on(t.seenAt)],
)
export type SessionRegionRow = typeof sessionRegions.$inferSelect

/**
 * One region check (PRM-352 rules 2 to 4). It stays pending until the person answers, and the answer
 * is what decides whether the session continues or ends suspicious.
 */
export const sessionRegionChallenges = table(
  'session_region_challenges',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    /** 'new_region' | 'impossible_travel'. */
    reason: text('reason').notNull(),
    fromRegion: text('from_region'),
    toRegion: text('to_region').notNull(),
    /** 'pending' | 'confirmed' | 'failed' | 'expired'. */
    state: text('state').notNull(),
    createdAt: text('created_at').notNull(),
    resolvedAt: text('resolved_at'),
  },
  (t) => [index('session_region_challenges_session_idx').on(t.sessionId, t.createdAt)],
)
export type SessionRegionChallengeRow = typeof sessionRegionChallenges.$inferSelect
