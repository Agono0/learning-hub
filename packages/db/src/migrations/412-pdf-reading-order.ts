/**
 * 412, reading order per page (spec 18/07 RAX-003, PDF-011).
 *
 * One row per change, so a page keeps its history: the current order is the highest version, and `kind` says
 * whether the row is a correction the reader made or the undo of one, which is how an undo knows how far back
 * to step. `block_ids` is the JSON array of block ids in reading order, empty when the page is back to its
 * detected order; the blocks themselves are extracted text and never stored twice. Additive and idempotent.
 */
import type { Migration } from './runner'

export const pdfReadingOrderMigration: Migration = {
  id: 412,
  name: 'pdf-reading-order',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "pdf_reading_order" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "document_id" TEXT NOT NULL,
      "page" INTEGER NOT NULL,
      "version" INTEGER NOT NULL,
      "block_ids" TEXT NOT NULL,
      "kind" TEXT NOT NULL DEFAULT 'correct',
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(`CREATE UNIQUE INDEX IF NOT EXISTS "pdf_reading_order_version_uq"
      ON "pdf_reading_order" ("document_id", "page", "version");`)
  },
}
