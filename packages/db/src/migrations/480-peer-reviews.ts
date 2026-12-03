import type { Migration } from './runner'

/**
 * Peer review of shared pages (spec 09 COL-1070 to COL-1075): the round an author opens, the
 * rubric it carries, and one row per reviewer. The assignment itself stays in main's
 * review_requests (one row per reviewer); these two tables hold only what that model cannot: the
 * rubric and the reviewer's scores. Additive and idempotent.
 */
export const peerReviewsMigration: Migration = {
  id: 480,
  name: 'peer-reviews',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS peer_review_rounds (
        id TEXT PRIMARY KEY NOT NULL,
        page_id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        author_id TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'named',
        due_at INTEGER,
        rubric TEXT NOT NULL,
        reviewers TEXT NOT NULL DEFAULT '[]',
        cancelled_at INTEGER,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS peer_review_rounds_page_idx
        ON peer_review_rounds (page_id, created_at);

      CREATE TABLE IF NOT EXISTS peer_review_scores (
        id TEXT PRIMARY KEY NOT NULL,
        round_id TEXT NOT NULL,
        reviewer_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'draft',
        scores TEXT NOT NULL,
        version_id TEXT,
        submitted_at INTEGER,
        opened_at INTEGER,
        withdrawn_at INTEGER,
        updated_at INTEGER NOT NULL,
        UNIQUE (round_id, reviewer_id)
      );
      CREATE INDEX IF NOT EXISTS peer_review_scores_round_idx ON peer_review_scores (round_id, status);
    `)
  },
}
