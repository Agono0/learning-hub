import type { Migration } from './runner'

/**
 * 530, reading positions per document, in a table of their own.
 *
 * Two lanes named one table. Migration 155 (reading-book, #1379) created `reading_positions` with
 * `source_id` as its primary key and no `id`; the reading-book repo (`readingOffsets`) writes
 * source-shaped rows into it today. Migration 388 (reading state, spec 18/02) assumed it was the
 * author of `reading_positions` with an `id INTEGER PRIMARY KEY`, used `CREATE TABLE IF NOT EXISTS`
 * (a no-op on every install, since 155 runs first) and `ALTER TABLE ... ADD COLUMN`, which cannot
 * add a primary key. So the document-position repo has selected a column that does not exist on
 * any install: every GET and PUT of /api/reader/documents/[documentId]/position answered 500.
 *
 * Rebuilding `reading_positions` into the document shape would drop the source shape that
 * `readingOffsets` is writing now. So the document positions get their own table,
 * `reading_doc_positions`, and `reading_positions` is not touched. Any document-shaped row an
 * earlier install managed to leave in `reading_positions` (document_id, actor_id and page all set)
 * is copied across; the original stays where it is. Additive and idempotent.
 *
 * Do not collapse the two tables into one; the pair is deliberate, not an accident.
 *   - `reading_positions` (source_id primary key): written by `readingOffsets` in
 *     packages/db/src/repos/reading-book.ts, one row per reading-book source.
 *   - `reading_doc_positions` (id primary key, document_id + actor_id + page): written by the
 *     document-position repo behind /api/reader/documents/[documentId]/position.
 * One table cannot hold both: SQLite cannot change a primary key in place, so it would need a
 * rebuild of `reading_positions`, which drops the source rows or their key. Merging them is only
 * safe as a data-moving migration that keeps both callers working and has a test on a database
 * that already has rows in both shapes.
 */
export const readingDocPositionsMigration: Migration = {
  id: 530,
  name: 'reading-doc-positions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "reading_doc_positions" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "document_id" INTEGER NOT NULL,
      "actor_id" TEXT NOT NULL,
      "page" INTEGER NOT NULL,
      "fraction" REAL NOT NULL DEFAULT 0,
      "page_count" INTEGER,
      "mode" TEXT NOT NULL DEFAULT 'scroll',
      "updated_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "reading_doc_positions_doc_actor_uq" ON "reading_doc_positions" ("document_id", "actor_id");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "reading_doc_positions_actor_updated_idx" ON "reading_doc_positions" ("actor_id", "updated_at");`,
    )
    const columns = new Set(
      (ctx.raw.prepare(`PRAGMA table_info("reading_positions")`).all() as { name: string }[]).map(
        (c) => c.name,
      ),
    )
    const shaped = [
      'document_id',
      'actor_id',
      'page',
      'fraction',
      'page_count',
      'mode',
      'updated_at',
    ]
    if (shaped.every((c) => columns.has(c))) {
      ctx.raw.exec(`INSERT OR IGNORE INTO "reading_doc_positions"
        ("document_id", "actor_id", "page", "fraction", "page_count", "mode", "updated_at")
        SELECT "document_id", "actor_id", "page", COALESCE("fraction", 0), "page_count",
               COALESCE("mode", 'scroll'), "updated_at"
        FROM "reading_positions"
        WHERE "document_id" IS NOT NULL AND "actor_id" IS NOT NULL AND "page" IS NOT NULL;`)
    }
  },
}
