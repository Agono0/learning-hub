import type { Migration } from './runner'

/**
 * 524, capture organize (spec 17 files 26, 29: MSC folders and merge, REF source library).
 *
 * Additive and idempotent:
 * - `quick_captures` gains `folder` (a slash path, null = unfiled) and `archived_at` (the bulk
 *   archive of stale captures, RNW-003; archived rows are hidden from the inbox, never deleted).
 * - `capture_sources`: the source library. A deleted source is a tombstone (`deleted_at`) so sync
 *   carries the deletion. `url_key` is the core `urlKey` of the URL for duplicate detection.
 * - `capture_merges`: one row per merge with the core `MergeRecord` as JSON, so undo needs nothing
 *   else. `undone_at` stamps an undo; the row stays as the audit.
 *
 * Both columns are nullable on purpose (same reason as 057 and 230): the generic sync merge binds
 * NULL for a column an older device's row does not carry.
 */
export const captureOrganizeMigration: Migration = {
  id: 524,
  name: 'capture-organize',
  up(ctx) {
    ctx.addColumn('quick_captures', 'folder', 'TEXT')
    ctx.addColumn('quick_captures', 'archived_at', 'TEXT')
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "capture_sources" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "kind" TEXT NOT NULL DEFAULT 'web',
      "title" TEXT NOT NULL,
      "authors" TEXT,
      "year" INTEGER,
      "url" TEXT,
      "url_key" TEXT,
      "publisher" TEXT,
      "container" TEXT,
      "doi" TEXT,
      "isbn" TEXT,
      "pages" TEXT,
      "capture_ids" TEXT,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "capture_sources_url_key_idx" ON "capture_sources" ("url_key");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "capture_merges" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "merge_key" TEXT NOT NULL,
      "record" TEXT NOT NULL,
      "note_id" INTEGER,
      "created_at" TEXT NOT NULL,
      "undone_at" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "capture_merges_key_uq" ON "capture_merges" ("merge_key");`,
    )
  },
}
