import type { Migration } from './runner'

/**
 * Review requests (spec 09 COL-036): a comment, block or page assigned to one
 * person with an optional due date and a small state machine. Additive and
 * idempotent; the inbox's "assigned to me" filter reads the open rows.
 */
export const reviewRequestsMigration: Migration = {
  id: 473,
  name: 'review-requests',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS review_requests (
        id TEXT PRIMARY KEY NOT NULL,
        target_kind TEXT NOT NULL,
        target_id TEXT NOT NULL,
        page_id TEXT NOT NULL REFERENCES workspace_pages(id),
        assignee_id TEXT NOT NULL,
        assigner_id TEXT NOT NULL,
        due_at INTEGER,
        state TEXT NOT NULL,
        decline_reason TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `)
    ctx.createIndex('review_requests_page_idx', 'review_requests', ['page_id', 'state'])
    ctx.createIndex('review_requests_assignee_idx', 'review_requests', ['assignee_id', 'state'])
  },
}
