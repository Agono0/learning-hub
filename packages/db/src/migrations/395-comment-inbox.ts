import type { Migration } from './runner'

/**
 * Comment inbox (spec 09 COL-029): per-reader read marks and page watches.
 *
 * `comment_inbox_state` is the reader's mark on a thread — the newest activity
 * they have seen. A missing row means never read, which the unread rule reads
 * as "read at time zero". `comment_page_watches` is the per-reader page watch:
 * a watched page's new threads join the inbox without a mention. Both are
 * additive and every step is idempotent.
 */
export const commentInboxMigration: Migration = {
  id: 395,
  name: 'comment-inbox',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS comment_inbox_state (
        user_id TEXT NOT NULL,
        thread_id TEXT NOT NULL REFERENCES comment_threads(id) ON DELETE CASCADE,
        read_at INTEGER,
        PRIMARY KEY (user_id, thread_id)
      );
      CREATE TABLE IF NOT EXISTS comment_page_watches (
        user_id TEXT NOT NULL,
        page_id TEXT NOT NULL REFERENCES workspace_pages(id),
        created_at INTEGER NOT NULL,
        PRIMARY KEY (user_id, page_id)
      );
    `)
    ctx.createIndex('comment_inbox_state_thread_idx', 'comment_inbox_state', ['thread_id'])
    ctx.createIndex('comment_page_watches_page_idx', 'comment_page_watches', ['page_id'])
  },
}
