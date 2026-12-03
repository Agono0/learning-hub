import type { Migration } from './runner'

/**
 * 532, a fixed-layout book's pages (18/25 EPB-004).
 *
 * One row per page image of a book whose layout is fixed, in reading order, with the media type, the size and the
 * bytes. The bytes are base64 text, as `workspace_file_blobs` is: the schema has no blob column type, and a row that
 * sync and backup serialise as JSON has to survive the round trip. Additive and idempotent: a source that is not a
 * fixed-layout book simply has no rows here, and nothing existing changes shape.
 *
 * This is the only table the reading-book lane adds at this number. The lane's other tables (`reading_books`,
 * `reading_book_chapters`, `reading_positions`, `reading_prefs`) are already created by migration 155 and by the
 * document-shape additions in 388, so this migration does not repeat them.
 */
export const readingBookPagesMigration: Migration = {
  id: 532,
  name: 'reading-book-pages',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "reading_book_pages" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      "source_id" INTEGER NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
      "ordinal" INTEGER NOT NULL,
      "href" TEXT NOT NULL,
      "media_type" TEXT NOT NULL,
      "byte_length" INTEGER NOT NULL,
      "data_base64" TEXT NOT NULL,
      "text_layer" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "reading_book_pages_ordinal_idx" ON "reading_book_pages" ("source_id", "ordinal");`,
    )
  },
}
