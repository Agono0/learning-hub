import type { Migration } from './runner'

/**
 * 388, reading positions (lane L6d, spec 18/02 PDF-001 and file 04 RDG-002; the spec's `040` was a placeholder).
 *
 * One row per reader per document: the page and how far down it, stored as a fraction of the page height so
 * the position survives a zoom change and a reload. `mode` keeps the layout the position was taken in, and
 * `updated_at` lets the shelf show the last thing read. Additive and idempotent.
 */
export const readingPositionsMigration: Migration = {
  id: 388,
  name: 'reading-positions',
  up(ctx) {
    // The reading-book lane (migration 155) created this same table earlier with a source-shaped
    // contract: source_id primary key, ordinal and char_offset. Whichever migration runs first wins,
    // so this one has to be additive on an existing table rather than assuming its own shape.
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "reading_positions" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "document_id" INTEGER NOT NULL,
      "actor_id" TEXT NOT NULL,
      "page" INTEGER NOT NULL,
      "fraction" REAL NOT NULL DEFAULT 0,
      "page_count" INTEGER,
      "mode" TEXT NOT NULL DEFAULT 'scroll',
      "updated_at" TEXT NOT NULL
    );`)
    for (const ddl of [
      `ALTER TABLE "reading_positions" ADD COLUMN "document_id" INTEGER`,
      `ALTER TABLE "reading_positions" ADD COLUMN "actor_id" TEXT`,
      `ALTER TABLE "reading_positions" ADD COLUMN "page" INTEGER`,
      `ALTER TABLE "reading_positions" ADD COLUMN "fraction" REAL DEFAULT 0`,
      `ALTER TABLE "reading_positions" ADD COLUMN "page_count" INTEGER`,
      `ALTER TABLE "reading_positions" ADD COLUMN "mode" TEXT DEFAULT 'scroll'`,
    ]) {
      try {
        ctx.raw.exec(ddl)
      } catch {
        // column already there: the table was created with the document shape above
      }
    }
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "reading_positions_doc_actor_uq" ON "reading_positions" ("document_id", "actor_id");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "reading_positions_actor_updated_idx" ON "reading_positions" ("actor_id", "updated_at");`,
    )
  },
}
