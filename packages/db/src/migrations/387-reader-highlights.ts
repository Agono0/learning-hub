import type { Migration } from './runner'

/**
 * 387, reader highlights (lane L6d, spec 18 file 03 ANN-001 and ANN-002; the spec's `040` was a placeholder).
 *
 * One highlight per row on a reading source (a PDF page, an EPUB or article paragraph). `highlight_key` is a
 * client-made unique id and the sync natural key `hl:<key>`, so two devices never share a key. The anchor
 * (`anchor_json`) holds the quote, context and offsets; `block_path` and `block_hash` say which block of the
 * source it sits in; `rects_json` holds PDF page rectangles as fractions. `status` is the last resolution
 * (`ok`, `moved`, `ambiguous`, `detached`). A removed or merged highlight is a tombstone (`deleted_at`, and
 * `merged_into` for a merge) so sync carries it. The older `highlights` table (triage, cards) is untouched.
 * Additive and idempotent.
 */
export const readerHighlightsMigration: Migration = {
  id: 387,
  name: 'reader-highlights',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "reader_highlights" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "highlight_key" TEXT NOT NULL,
      "source_id" INTEGER NOT NULL,
      "block_path" TEXT NOT NULL,
      "block_hash" TEXT NOT NULL,
      "quote" TEXT NOT NULL,
      "anchor_json" TEXT NOT NULL,
      "color" TEXT NOT NULL DEFAULT 'yellow',
      "note" TEXT,
      "page" INTEGER,
      "rects_json" TEXT,
      "status" TEXT NOT NULL DEFAULT 'ok',
      "author_id" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT,
      "merged_into" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "reader_highlights_key_uq" ON "reader_highlights" ("highlight_key");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "reader_highlights_source_idx" ON "reader_highlights" ("source_id", "block_path");`,
    )
  },
}
