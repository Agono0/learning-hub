import type { Migration } from './runner'

/**
 * Comments (spec 04 PGS-310 to PGS-315): threads, comments and mentions. A thread with a null
 * block id is the page footer discussion. Everything is additive, so an older database only
 * gains tables, and every step is idempotent.
 */
export const commentsMigration: Migration = {
  id: 70,
  name: 'comments',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS comment_threads (
        id TEXT PRIMARY KEY NOT NULL,
        workspace_id TEXT NOT NULL,
        page_id TEXT NOT NULL REFERENCES workspace_pages(id),
        block_id TEXT,
        start_offset INTEGER,
        end_offset INTEGER,
        quote TEXT,
        created_by TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        resolved_at INTEGER,
        resolved_by TEXT,
        orphaned_at INTEGER,
        deleted_at INTEGER
      );
      CREATE TABLE IF NOT EXISTS comment_comments (
        id TEXT PRIMARY KEY NOT NULL,
        thread_id TEXT NOT NULL REFERENCES comment_threads(id) ON DELETE CASCADE,
        reply_to_id TEXT,
        body TEXT NOT NULL,
        author_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        edited_at INTEGER,
        deleted_at INTEGER
      );
      CREATE TABLE IF NOT EXISTS comment_mentions (
        comment_id TEXT NOT NULL REFERENCES comment_comments(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        notified_at INTEGER,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (comment_id, user_id)
      );
    `)
    ctx.createIndex('comment_threads_page_idx', 'comment_threads', ['page_id', 'resolved_at'])
    ctx.createIndex('comment_threads_block_idx', 'comment_threads', ['block_id'])
    ctx.createIndex('comment_comments_thread_idx', 'comment_comments', ['thread_id', 'created_at'])
  },
}
