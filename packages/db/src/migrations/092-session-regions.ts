/**
 * 092, the region a session runs in (spec 11.31, PRM-352).
 *
 * Two additive tables. `session_regions` keeps one coarse label and its point per session, which is
 * what a change is judged against; `session_region_challenges` keeps each check that was raised, so
 * an unanswered one still shows and an answer is a row rather than a hope.
 *
 * Number from this lane's block (088 to 093). Fresh databases get both tables from `schema.ts`;
 * this brings an existing one up without touching a row.
 */
import type { Migration } from './runner'

export const sessionRegionsMigration: Migration = {
  id: 92,
  name: 'session-regions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "session_regions" (
      "session_id" TEXT PRIMARY KEY,
      "region" TEXT NOT NULL,
      "lat" REAL NOT NULL,
      "lon" REAL NOT NULL,
      "seen_at" TEXT NOT NULL,
      "confirmed_at" TEXT
    );`)
    ctx.createIndex('session_regions_seen_idx', 'session_regions', ['seen_at'])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "session_region_challenges" (
      "id" TEXT PRIMARY KEY,
      "session_id" TEXT NOT NULL,
      "reason" TEXT NOT NULL,
      "from_region" TEXT,
      "to_region" TEXT NOT NULL,
      "state" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "resolved_at" TEXT
    );`)
    ctx.createIndex('session_region_challenges_session_idx', 'session_region_challenges', [
      'session_id',
      'created_at',
    ])
  },
}
