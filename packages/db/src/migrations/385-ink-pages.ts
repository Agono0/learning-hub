import type { Migration } from './runner'

/**
 * 385, vector ink pages and strokes (lane L6d, spec 18 file 01 INK-001; the spec's migration `040` was
 * a placeholder, the integrator's L6d block is 385-390).
 *
 * - `ink_pages`: one page per `(owner_type, owner_id, page_no)`. `page_key` is that triple joined with
 *   colons and is the sync natural key `page:<pageKey>`. Width and height are page units.
 * - `ink_strokes`: one row per stroke, `payload_json` is the compact core payload. `stroke_key` is the
 *   client stroke id, unique per page, so a retried batch is idempotent and sync merges by
 *   `page:<pageKey>:stroke:<strokeKey>`. `seq` orders strokes within a page. Deleting a stroke (undo, an
 *   eraser) sets `deleted_at`: a tombstone, so sync carries the removal and redo can bring it back with
 *   the same id. A hard delete would look like a stroke that never existed.
 *
 * Both additive and idempotent. Synced tables, not device-local.
 */
export const inkPagesMigration: Migration = {
  id: 385,
  name: 'ink-pages',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "ink_pages" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "page_key" TEXT NOT NULL,
      "owner_type" TEXT NOT NULL,
      "owner_id" TEXT NOT NULL,
      "page_no" INTEGER NOT NULL DEFAULT 0,
      "width" REAL NOT NULL,
      "height" REAL NOT NULL,
      "background" TEXT NOT NULL DEFAULT 'blank',
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "ink_pages_key_uq" ON "ink_pages" ("page_key");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "ink_pages_owner_idx" ON "ink_pages" ("owner_type", "owner_id");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "ink_strokes" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "page_key" TEXT NOT NULL,
      "stroke_key" TEXT NOT NULL,
      "seq" INTEGER NOT NULL,
      "payload_json" TEXT NOT NULL,
      "author_id" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "ink_strokes_key_uq" ON "ink_strokes" ("page_key", "stroke_key");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "ink_strokes_page_seq_idx" ON "ink_strokes" ("page_key", "seq");`,
    )
  },
}
