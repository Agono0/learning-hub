import type { Migration } from './runner'

/**
 * 722, an exam attempt that is a score only.
 *
 * LMS-225 rule 7: a course that states no pass mark shows the score and never a pass or a fail. The
 * rule was implemented in core (`decidePassed(score, null)` returns null) and the panel already
 * renders `l9.exam.scoreOnly`, but the column was NOT NULL, so the answer had nowhere to go: the
 * write path compared the score to a spec default of 0.8 the course never set, and a learner under
 * that number was told they failed an exam that never asked for one.
 *
 * SQLite cannot drop NOT NULL in place, so this rebuilds the table: create the nullable shape, copy
 * every row, drop the old one, rename, and rebuild its one index. Guarded on `pragma table_info`, so
 * a fresh database — whose DDL already comes from `schema.ts` with the nullable column — returns
 * without touching anything, and a second run is a no-op.
 */
const TABLE = 'course_exam_attempts'

export const examAttemptPassedNullableMigration: Migration = {
  id: 742,
  name: 'exam-attempt-passed-nullable',
  up(ctx) {
    if (!ctx.hasTable(TABLE)) return
    const columns = ctx.raw.pragma(`table_info("${TABLE}")`) as { name: string; notnull: number }[]
    const passed = columns.find((c) => c.name === 'passed')
    if (!passed || passed.notnull === 0) return
    ctx.raw.exec(`
      CREATE TABLE "course_exam_attempts_rebuilt" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "course_id" integer NOT NULL,
        "score" real NOT NULL,
        "passed" integer,
        "results" text NOT NULL DEFAULT '[]',
        "taken_at" text NOT NULL,
        "learner_id" text,
        "bank_id" integer,
        "bank_version" integer,
        FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE cascade
      );
      INSERT INTO "course_exam_attempts_rebuilt"
        ("id", "course_id", "score", "passed", "results", "taken_at", "learner_id", "bank_id", "bank_version")
        SELECT "id", "course_id", "score", "passed", "results", "taken_at", "learner_id", "bank_id", "bank_version"
        FROM "${TABLE}";
      DROP TABLE "${TABLE}";
      ALTER TABLE "course_exam_attempts_rebuilt" RENAME TO "${TABLE}";
    `)
    ctx.createIndex('course_exam_attempts_course_idx', TABLE, ['course_id'])
  },
}
