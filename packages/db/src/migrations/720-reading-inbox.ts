import type { Migration } from './runner'

/**
 * 720, the reading inbox (spec 18/06 RWF-009).
 *
 * One new table and its two indexes; nothing existing changes shape. `packages/core/src/reading/inbox.ts`
 * owns the ordering and the four reasons, and `repos/reading-inbox.ts` moves the rows.
 *
 *   reading_queue   one row per thing saved to read later; `url_key` is the normalized address a
 *                   duplicate is decided on (CLP-007), unique so two imports of the same file cannot
 *                   write the same link twice. SQLite allows many NULLs in a unique index, so the rows
 *                   that point at a source instead of an address are unaffected.
 *
 * Additive and idempotent: a database built from `schema.ts` already has the table, and an older one
 * gets it here.
 */
export const readingInboxMigration: Migration = {
  id: 720,
  name: 'reading-inbox',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS reading_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        url TEXT,
        url_key TEXT,
        source_id INTEGER,
        reason TEXT,
        folder TEXT,
        added_at TEXT NOT NULL,
        read_at TEXT,
        workspace_id TEXT NOT NULL DEFAULT 'local'
      );
      CREATE UNIQUE INDEX IF NOT EXISTS reading_queue_url_key_idx ON reading_queue (url_key);
      CREATE INDEX IF NOT EXISTS reading_queue_reason_idx ON reading_queue (reason);
    `)
  },
}
