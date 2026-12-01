import type { Migration } from './runner'

/**
 * Peer review of shared pages (spec 09 COL-1070 to COL-1075): the request an author makes, the
 * rubric it carries, and one row per reviewer. Additive and idempotent.
 */
export const peerReviewsMigration: Migration = {
  id: 480,
  name: 'peer-reviews',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_review_requests (
        id TEXT PRIMARY KEY NOT NULL,
        page_id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        author_id TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'named',
        due_at INTEGER,
        rubric TEXT NOT NULL,
        cancelled_at INTEGER,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS page_review_requests_page_idx
        ON page_review_requests (page_id, created_at);

      CREATE TABLE IF NOT EXISTS page_reviews (
        id TEXT PRIMARY KEY NOT NULL,
        request_id TEXT NOT NULL,
        reviewer_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'draft',
        scores TEXT NOT NULL,
        version_id TEXT,
        submitted_at INTEGER,
        opened_at INTEGER,
        withdrawn_at INTEGER,
        updated_at INTEGER NOT NULL,
        UNIQUE (request_id, reviewer_id)
      );
      CREATE INDEX IF NOT EXISTS page_reviews_request_idx ON page_reviews (request_id, status);
    `)
  },
}
