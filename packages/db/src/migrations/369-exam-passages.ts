import type { Migration } from './runner'

/**
 * 369, authored exam passages (spec 24/09 ARE-129). One table, `exam_passages`,
 * holding the text a set of questions reads from with its declared language and
 * direction, its glossary footnotes and its word count; plus one additive column
 * on `exam_questions` so a question can point at the passage it reads from by
 * stable id. Idempotent: the table is created only when absent and the column
 * only when `PRAGMA table_info` does not list it, so a database built from
 * schema.ts by drizzle push is left alone.
 */
export const examPassagesMigration: Migration = {
  id: 369,
  name: 'exam-passages',
  up(ctx) {
    const tables = new Set(
      (
        ctx.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as {
          name: string
        }[]
      ).map((t) => t.name),
    )
    if (!tables.has('exam_passages')) {
      ctx.raw.exec(`
        CREATE TABLE exam_passages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          profile_id INTEGER NOT NULL REFERENCES exam_profiles(id) ON DELETE CASCADE,
          stable_id TEXT NOT NULL,
          title TEXT NOT NULL,
          body TEXT NOT NULL,
          language TEXT NOT NULL,
          direction TEXT NOT NULL DEFAULT 'auto',
          footnotes TEXT NOT NULL DEFAULT '[]',
          word_count INTEGER NOT NULL DEFAULT 0,
          words_per_minute INTEGER,
          retired_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE UNIQUE INDEX exam_passages_profile_stable_uq ON exam_passages (profile_id, stable_id);
        CREATE INDEX exam_passages_profile_idx ON exam_passages (profile_id);
      `)
    }
    if (tables.has('exam_questions')) {
      const cols = new Set(
        (ctx.raw.prepare('PRAGMA table_info(exam_questions)').all() as { name: string }[]).map(
          (c) => c.name,
        ),
      )
      if (!cols.has('passage_stable_id')) {
        ctx.raw.exec('ALTER TABLE exam_questions ADD COLUMN passage_stable_id TEXT;')
      }
    }
  },
}
