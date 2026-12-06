/**
 * Migration 742: an attempt with no pass or fail (LMS-225 rule 7). A course that states no pass mark
 * shows a score only, so `course_exam_attempts.passed` has to accept null. SQLite cannot drop NOT
 * NULL in place, so the migration rebuilds the table; this proves every row and the index survive it.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { examAttemptPassedNullableMigration } from '../src/migrations/742-exam-attempt-passed-nullable'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

/** The table as it was before 742: `passed` NOT NULL, with the learner column 717 added. */
const LEGACY_DDL = `
  CREATE TABLE courses (id integer PRIMARY KEY);
  CREATE TABLE course_exam_attempts (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    course_id integer NOT NULL,
    score real NOT NULL,
    passed integer NOT NULL,
    results text NOT NULL DEFAULT '[]',
    taken_at text NOT NULL,
    learner_id text,
    bank_id integer,
    bank_version integer,
    FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE cascade
  );
  CREATE INDEX course_exam_attempts_course_idx ON course_exam_attempts (course_id);
  INSERT INTO courses (id) VALUES (1);
`

const ctxOf = (raw: Database.Database) => createMigrationContext(raw as unknown as RawSqliteHandle)

describe('migration 742', () => {
  it('is registered in order', () => {
    assertMigrationOrder(MIGRATIONS)
    expect(MIGRATIONS.some((m) => m.id === 742)).toBe(true)
  })

  it('makes passed nullable and keeps every row, its values and the index', () => {
    const raw = new Database(':memory:')
    raw.exec(LEGACY_DDL)
    raw.exec(`INSERT INTO course_exam_attempts
      (course_id, score, passed, results, taken_at, learner_id, bank_id, bank_version)
      VALUES (1, 0.5, 0, '[1,0,0]', '2026-06-01T10:00:00.000Z', 'learner-a', 7, 3)`)
    const ctx = ctxOf(raw)
    examAttemptPassedNullableMigration.up(ctx)
    // Second run is a no-op: the column is nullable now, so the rebuild is skipped.
    examAttemptPassedNullableMigration.up(ctx)

    const columns = raw.pragma('table_info("course_exam_attempts")') as {
      name: string
      notnull: number
    }[]
    expect(columns.find((c) => c.name === 'passed')!.notnull).toBe(0)
    expect(columns.map((c) => c.name)).toEqual([
      'id',
      'course_id',
      'score',
      'passed',
      'results',
      'taken_at',
      'learner_id',
      'bank_id',
      'bank_version',
    ])

    const kept = raw
      .prepare(
        'SELECT id, course_id, score, passed, results, taken_at, learner_id, bank_id, bank_version FROM course_exam_attempts',
      )
      .get()
    expect(kept).toEqual({
      id: 1,
      course_id: 1,
      score: 0.5,
      passed: 0,
      results: '[1,0,0]',
      taken_at: '2026-06-01T10:00:00.000Z',
      learner_id: 'learner-a',
      bank_id: 7,
      bank_version: 3,
    })

    const index = raw
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'course_exam_attempts' AND name = 'course_exam_attempts_course_idx'",
      )
      .get()
    expect(index).toBeTruthy()

    // And the reason for the rebuild: a row can now say "no result".
    raw.exec(`INSERT INTO course_exam_attempts
      (course_id, score, passed, results, taken_at)
      VALUES (1, 0.4, NULL, '[]', '2026-06-02T10:00:00.000Z')`)
    const nulls = raw
      .prepare('SELECT count(*) AS n FROM course_exam_attempts WHERE passed IS NULL')
      .get() as { n: number }
    expect(nulls.n).toBe(1)
  })

  it('leaves a database whose column is already nullable untouched', () => {
    const raw = new Database(':memory:')
    raw.exec('CREATE TABLE course_exam_attempts (id integer PRIMARY KEY, passed integer)')
    raw.exec('INSERT INTO course_exam_attempts (id, passed) VALUES (1, NULL)')
    const ctx = ctxOf(raw)
    expect(() => examAttemptPassedNullableMigration.up(ctx)).not.toThrow()
    const columns = raw.pragma('table_info("course_exam_attempts")') as { name: string }[]
    expect(columns.map((c) => c.name)).toEqual(['id', 'passed'])
  })

  it('does nothing on a database with no course_exam_attempts table', () => {
    const raw = new Database(':memory:')
    const ctx = ctxOf(raw)
    expect(() => examAttemptPassedNullableMigration.up(ctx)).not.toThrow()
  })
})
