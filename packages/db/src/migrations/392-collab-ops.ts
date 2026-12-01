import type { Migration } from './runner'

/**
 * 392, collaboration op log (spec 09 COL-001, ADR 0005).
 *
 * One row per op of a page, in arrival order: `id` is the page's sequence number that clients page by.
 * `op_key` is the op's own stable key, so a client that sends the same op twice stores it once. The
 * op is plain JSON; the log is append-only and nothing here edits or reorders it. On the sync skip
 * list: ops travel through the collab transport, and merging a snapshot of this table would duplicate
 * the log. Additive and idempotent.
 */
export const collabOpsMigration: Migration = {
  id: 392,
  name: 'collab-ops',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "collab_ops" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "page_id" TEXT NOT NULL,
      "op_key" TEXT NOT NULL,
      "replica" TEXT NOT NULL,
      "op_json" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "collab_ops_key_uq" ON "collab_ops" ("page_id", "op_key");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "collab_ops_page_idx" ON "collab_ops" ("page_id", "id");`,
    )
  },
}
