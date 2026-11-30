import type { Migration } from './runner'

/**
 * Slot 176 (lane L9 block 166 to 185). The term review of grants and the timed run record
 * (LMS-174, LMS-173): each live extension or accommodation is marked keep or end per term, and a run
 * keeps the time limit it started with so a resume never re-reads the accommodation.
 */
export const accommodationReviewsMigration: Migration = {
  id: 176,
  name: 'accommodation-reviews',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS accommodation_reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        term_start INTEGER NOT NULL,
        term_end INTEGER NOT NULL,
        item_kind TEXT NOT NULL,
        item_id INTEGER NOT NULL,
        decision TEXT,
        reviewer_id TEXT,
        decided_at INTEGER
      );
      CREATE UNIQUE INDEX IF NOT EXISTS accommodation_reviews_item_idx
        ON accommodation_reviews(term_start, item_kind, item_id);
      CREATE TABLE IF NOT EXISTS attempt_runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        attempt_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        started_at INTEGER NOT NULL,
        limit_seconds INTEGER NOT NULL,
        state TEXT NOT NULL,
        interrupted_at INTEGER,
        ended_at INTEGER,
        accommodated INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS attempt_runs_attempt_idx ON attempt_runs(attempt_id);
    `)
  },
}
