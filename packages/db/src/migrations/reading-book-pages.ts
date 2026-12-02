import type { Migration } from './runner'

/**
 * Unnumbered on purpose (18/25 EPB-004).
 *
 * The number, the file name and the registry position are the merger's to set at merge to main's max + 1, so this file
 * ships without one and is not listed in `MIGRATIONS`. Fresh databases get the table from `schema.ts`; this migration
 * brings an existing database up to it and is idempotent, so registering it later cannot fail on a database that already
 * has the table.
 *
 * What it adds: the page images of a fixed-layout book, one row each, in reading order, with the media type, the size,
 * the bytes and whatever text the page document carried. Nothing existing changes shape; a source that is not a
 * fixed-layout book simply has no rows here.
 */
export const readingBookPagesMigration: Migration = {
  id: 0, // assigned by the merger; a migration with id 0 is never registered, so it never runs.
  name: 'reading-book-pages',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS reading_book_pages (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        source_id INTEGER NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
        ordinal INTEGER NOT NULL,
        href TEXT NOT NULL,
        media_type TEXT NOT NULL,
        byte_length INTEGER NOT NULL,
        bytes BLOB NOT NULL,
        text_layer TEXT
      );
      CREATE UNIQUE INDEX IF NOT EXISTS reading_book_pages_ordinal_idx
        ON reading_book_pages (source_id, ordinal);
    `)
  },
}
