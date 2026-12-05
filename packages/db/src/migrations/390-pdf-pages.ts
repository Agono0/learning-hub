import type { Migration } from './runner'

/**
 * 390, PDF page text (lane L6d, spec 18/02 PDF-002 and PDF-005; the spec's `040` was a placeholder).
 *
 * The extracted text layer of one page, with its word boxes so a match can be drawn on the page and a
 * selection can be turned into a highlight rectangle. `has_text` is 0 for a scanned page, which the reader
 * offers OCR for, and `confidence` carries the low marker for a layer that extracts as garbage. `state`
 * says which of the three it is, so the reader does not have to re-derive it. Additive and idempotent.
 */
export const pdfPagesMigration: Migration = {
  id: 390,
  name: 'pdf-pages',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "pdf_pages" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "document_id" INTEGER NOT NULL,
      "page" INTEGER NOT NULL,
      "text" TEXT NOT NULL DEFAULT '',
      "boxes_json" TEXT,
      "has_text" INTEGER NOT NULL DEFAULT 1,
      "confidence" REAL NOT NULL DEFAULT 1,
      "state" TEXT NOT NULL DEFAULT 'text',
      "updated_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "pdf_pages_doc_page_uq" ON "pdf_pages" ("document_id", "page");`,
    )
  },
}
