import type { Migration } from './runner'

/**
 * 411, the document outline of a PDF (lane L6d, spec 18/02 PDF-004; block 411-412 granted for the outline).
 *
 * The outline belongs to the file and is read only, so it is copied in once at ingest and never edited by
 * the reader. `nodes_json` holds the tree the file carries (title, page, children) and `page_count` the
 * length it was resolved against, so a jump can be checked against the document before it is offered.
 * One row per document, replaced on re-ingest. Additive and idempotent.
 */
export const pdfOutlineMigration: Migration = {
  id: 411,
  name: 'pdf-outline',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "pdf_outline" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "document_id" INTEGER NOT NULL,
      "nodes_json" TEXT NOT NULL DEFAULT '[]',
      "page_count" INTEGER,
      "extracted_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "pdf_outline_doc_uq" ON "pdf_outline" ("document_id");`,
    )
  },
}
