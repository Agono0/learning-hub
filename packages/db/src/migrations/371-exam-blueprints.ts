import type { Migration } from './runner'

/**
 * 371, reusable exam blueprints (spec 24/22 ARE-222). One table,
 * `exam_blueprints`, holding the structure of an exam without its questions:
 * the profile config it applies, its provenance and its author credit line.
 * Idempotent: the table is created only when absent, so a database built from
 * schema.ts by drizzle push is left alone.
 */
export const examBlueprintsMigration: Migration = {
  id: 371,
  name: 'exam-blueprints',
  up(ctx) {
    const tables = new Set(
      (
        ctx.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as {
          name: string
        }[]
      ).map((t) => t.name),
    )
    if (!tables.has('exam_blueprints')) {
      ctx.raw.exec(`
        CREATE TABLE exam_blueprints (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name_en TEXT NOT NULL,
          name_ar TEXT NOT NULL,
          config TEXT NOT NULL,
          provenance TEXT,
          author_credit TEXT NOT NULL DEFAULT '',
          retired_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX exam_blueprints_name_idx ON exam_blueprints (name_en);
      `)
    }
  },
}
