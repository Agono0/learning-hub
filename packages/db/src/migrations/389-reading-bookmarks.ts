import type { Migration } from './runner'

/**
 * 389, reading bookmarks (lane L6d, spec 18/02 PDF-004; the spec's `040` was a placeholder).
 *
 * The reader's own bookmarks, on top of whatever outline the file carries. A bookmark is a page plus a
 * fraction of that page, the same shape as a reading position, with an optional label that makes it
 * findable from the command palette. `bookmark_key` is a client-made unique id and the sync natural key
 * `bm:<key>`, so two devices never collide. Removing one is a tombstone so sync carries the removal.
 * Additive and idempotent.
 */
export const readingBookmarksMigration: Migration = {
  id: 389,
  name: 'reading-bookmarks',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "reading_bookmarks" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "bookmark_key" TEXT NOT NULL,
      "document_id" INTEGER NOT NULL,
      "page" INTEGER NOT NULL,
      "fraction" REAL NOT NULL DEFAULT 0,
      "label" TEXT,
      "author_id" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "reading_bookmarks_key_uq" ON "reading_bookmarks" ("bookmark_key");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "reading_bookmarks_doc_idx" ON "reading_bookmarks" ("document_id", "page");`,
    )
  },
}
