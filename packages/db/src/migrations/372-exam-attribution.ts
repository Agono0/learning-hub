import type { Migration } from './runner'

/**
 * 372, question provenance (spec 24/16 ARE-186). Three additive columns on
 * `exam_questions`: the source type, a free-text reference and the author's
 * license note. They default to `unknown`, `NULL` and empty, which is exactly
 * what rule 4 asks a question written before provenance existed to show, so no
 * row is rewritten and nothing is fabricated. Idempotent: each column is added
 * only when `PRAGMA table_info` does not list it.
 */
export const examAttributionMigration: Migration = {
  id: 372,
  name: 'exam-attribution',
  up(ctx) {
    const cols = new Set(
      (ctx.raw.prepare('PRAGMA table_info(exam_questions)').all() as { name: string }[]).map(
        (c) => c.name,
      ),
    )
    if (!cols.has('provenance_source')) {
      ctx.raw.exec(
        "ALTER TABLE exam_questions ADD COLUMN provenance_source TEXT NOT NULL DEFAULT 'unknown';",
      )
    }
    if (!cols.has('provenance_ref')) {
      ctx.raw.exec('ALTER TABLE exam_questions ADD COLUMN provenance_ref TEXT;')
    }
    if (!cols.has('license_note')) {
      ctx.raw.exec("ALTER TABLE exam_questions ADD COLUMN license_note TEXT NOT NULL DEFAULT '';")
    }
  },
}
