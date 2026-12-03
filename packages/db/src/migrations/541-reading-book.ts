import type { Migration } from './runner'

/**
 * The reading book (18/25 EPB-002, 18/30 RDM-005/006), number 541: 539 billing tables and 540 collab_ops
 * actor_id were allocated first. Arrived unnumbered from feat/unit-t6, where it was never registered and so
 * never ran; the number and the registry entry are set here.
 *
 * Fresh databases get the tables from `schema.ts` directly; this migration exists only to bring an existing
 * database up to it, and it is idempotent, so registering it cannot fail on a database that already has the
 * tables.
 *
 * What it adds: the book an imported EPUB becomes (its spine, per chapter, and the reader's direction override for
 * it), the position the reader left off at, and the reader's own settings. Nothing existing changes shape, and no row
 * is rewritten: a source that was never opened as a book simply has no rows here.
 */
export const readingBookMigration: Migration = {
  id: 541,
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

      CREATE TABLE IF NOT EXISTS reading_prefs (
        id TEXT PRIMARY KEY NOT NULL DEFAULT 'default',
        settings TEXT NOT NULL DEFAULT '{}',
        updated_at TEXT NOT NULL
      );
    `)
    // `reading_positions` is not created here: 388 owns that CREATE, and two migrations claiming one
    // table is the collision the registration gate refuses. On every install 388 runs first, so the
    // table exists by now - in the document shape, because the reading-book lane's own migration
    // (#1379) never got a number and never ran. The source-shaped columns the reading-book repo
    // writes are therefore added here, additively, the way 388 adds its own.
    for (const ddl of [
      `ALTER TABLE "reading_positions" ADD COLUMN "source_id" INTEGER`,
      `ALTER TABLE "reading_positions" ADD COLUMN "ordinal" INTEGER NOT NULL DEFAULT 0`,
      `ALTER TABLE "reading_positions" ADD COLUMN "char_offset" INTEGER NOT NULL DEFAULT 0`,
      `ALTER TABLE "reading_positions" ADD COLUMN "percent" REAL NOT NULL DEFAULT 0`,
      `ALTER TABLE "reading_positions" ADD COLUMN "device" TEXT`,
    ]) {
      try {
        ctx.raw.exec(ddl)
      } catch {
        // column already there: a database created from schema.ts has the source shape already
      }
    }
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "reading_positions_source_updated_idx" ON "reading_positions" ("updated_at");`,
    )
  },
}
