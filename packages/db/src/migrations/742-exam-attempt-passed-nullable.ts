import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'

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
// Contexts are created per runner invocation. Never share a capture between connections or retries.
const beforeCounts = new WeakMap<MigrationContext, number>()
/** The table was absent when `up` ran, so there is no count to compare - only an absence to keep. */
const ABSENT = -1

function rowCount(ctx: MigrationContext): number {
  const row = ctx.raw.prepare(`SELECT COUNT(*) AS n FROM "${TABLE}"`).get() as { n: number }
  if (!Number.isSafeInteger(row.n) || row.n < 0) throw new Error('742: invalid row count')
  return row.n
}

export const examAttemptPassedNullableMigration: Migration = {
  id: 742,
  name: 'exam-attempt-passed-nullable',
  up(ctx) {
    beforeCounts.delete(ctx)
    if (!ctx.hasTable(TABLE)) {
      // Nothing to rebuild. Record that, because `verify` cannot tell an absent table from a
      // capture that never happened, and the second is the bug it exists to catch.
      beforeCounts.set(ctx, ABSENT)
      return
    }
    const before = rowCount(ctx)
    const columns = ctx.raw.pragma(`table_info("${TABLE}")`) as { name: string; notnull: number }[]
    const passed = columns.find((c) => c.name === 'passed')
    if (!passed) throw new Error('742: missing passed column')
    if (passed.notnull === 0) {
      beforeCounts.set(ctx, before)
      return
    }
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
    beforeCounts.set(ctx, before)
  },
  verify(ctx): BackfillRun {
    const before = beforeCounts.get(ctx)
    // Consume before reading anything that can throw. A second verify cannot reuse this capture.
    beforeCounts.delete(ctx)
    if (before === undefined) throw new Error('742: missing pre-copy count capture')
    if (before === ABSENT) {
      if (ctx.hasTable(TABLE)) throw new Error('742: the table appeared while the step ran')
      const ranAt = new Date().toISOString()
      return {
        result: verifyBackfill({
          migration: 'exam-attempt-passed-nullable',
          compared: 0,
          mismatched: 0,
          sampleIds: [],
          batches: [],
          onCopy: false,
          ranAt,
        }),
        scanned: 0,
        truncated: false,
        complete: true,
        onCopy: false,
        batches: [],
        ranAt,
      }
    }
    const after = rowCount(ctx)
    if (after !== before) throw new Error(`742: row count changed from ${before} to ${after}`)
    const columns = ctx.raw.pragma(`table_info("${TABLE}")`) as { name: string; notnull: number }[]
    const passed = columns.find((column) => column.name === 'passed')
    if (!passed || passed.notnull !== 0) throw new Error('742: passed must exist and be nullable')
    const ranAt = new Date().toISOString()
    const batches = before === 0 ? [] : [before]
    // Count/schema invariants above throw within the migration transaction. They are not row
    // mismatches: the existing BackfillRun model cannot record them as blocked row comparisons.
    return {
      result: verifyBackfill({
        migration: 'exam-attempt-passed-nullable',
        compared: before,
        mismatched: 0,
        sampleIds: [],
        batches,
        onCopy: false,
        ranAt,
      }),
      scanned: before,
      truncated: false,
      complete: true,
      onCopy: false,
      batches,
      ranAt,
    }
  },
}
