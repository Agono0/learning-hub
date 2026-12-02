import type { Migration } from './runner'

/**
 * Unnumbered on purpose (18/25 EPB-002, 18/30 RDM-005/006).
 *
 * The number, the file name and the registry position are the merger's to set at merge to main's max + 1, so this file
 * ships without one and is not yet listed in `MIGRATIONS`. Fresh databases get the tables from `schema.ts` directly;
 * this migration exists only to bring an existing database up to it, and it is idempotent, so registering it later
 * cannot fail on a database that already has the tables.
 *
 * What it adds: the book an imported EPUB becomes (its spine, per chapter, and the reader's direction override for
 * it), the position the reader left off at, and the reader's own settings. Nothing existing changes shape, and no row
 * is rewritten: a source that was never opened as a book simply has no rows here.
 */
export const readingBookMigration: Migration = {
  id: 0, // assigned by the merger; a migration with id 0 is never registered, so it never runs.
  name: 'reading-book',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS reading_books (
        source_id INTEGER PRIMARY KEY NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
        direction TEXT,
        imported_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS reading_books_updated_idx ON reading_books (updated_at);

      CREATE TABLE IF NOT EXISTS reading_book_chapters (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        source_id INTEGER NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
        ordinal INTEGER NOT NULL,
        spine_id TEXT NOT NULL,
        title TEXT NOT NULL,
        markdown TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS reading_book_chapters_ordinal_idx
        ON reading_book_chapters (source_id, ordinal);

      CREATE TABLE IF NOT EXISTS reading_positions (
        source_id INTEGER PRIMARY KEY NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
        ordinal INTEGER NOT NULL DEFAULT 0,
        char_offset INTEGER NOT NULL DEFAULT 0,
        percent REAL NOT NULL DEFAULT 0,
        device TEXT,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS reading_positions_updated_idx ON reading_positions (updated_at);

      CREATE TABLE IF NOT EXISTS reading_prefs (
        id TEXT PRIMARY KEY NOT NULL DEFAULT 'default',
        settings TEXT NOT NULL DEFAULT '{}',
        updated_at TEXT NOT NULL
      );
    `)
  },
}
