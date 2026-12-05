/**
 * Migration 503: a completion belongs to a learner (LMS-206 follow-up).
 *
 * The backfill is the part worth pinning: a legacy row is attributed only where the course has exactly
 * one enrolment, and is left NULL where the course has none or several. Both cases are asserted here so
 * the ambiguity is pinned rather than described.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { lessonProgressLearnerMigration } from '../src/migrations/503-lesson-progress-learner'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

/** A database in the shape 503 finds: the lessonId-only unique index, and lessons inside courses. */
function legacyDb() {
  const raw = new Database(':memory:')
  raw.exec(`
    CREATE TABLE courses (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL);
    CREATE TABLE units (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, course_id INTEGER NOT NULL);
    CREATE TABLE lessons (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, unit_id INTEGER NOT NULL);
    CREATE TABLE enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      course_id INTEGER NOT NULL,
      user_id TEXT NOT NULL
    );
    CREATE TABLE lesson_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      lesson_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'in_progress',
      started_at TEXT NOT NULL,
      completed_at TEXT,
      time_spent_sec INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 0,
      correct INTEGER NOT NULL DEFAULT 0,
      reflections TEXT,
      updated_at TEXT NOT NULL
    );
    CREATE UNIQUE INDEX lesson_progress_lesson_idx ON lesson_progress(lesson_id);

    INSERT INTO courses (id) VALUES (1), (2), (3);
    INSERT INTO units (id, course_id) VALUES (11, 1), (12, 2), (13, 3);
    INSERT INTO lessons (id, unit_id) VALUES (101, 11), (102, 12), (103, 13);

    -- course 1: exactly one learner, so the row is attributable
    INSERT INTO enrollments (course_id, user_id) VALUES (1, 'only-learner');
    -- course 2: two learners, so neither of them can be proved the owner
    INSERT INTO enrollments (course_id, user_id) VALUES (2, 'learner-a'), (2, 'learner-b');
    -- course 3: nobody enrolled

    INSERT INTO lesson_progress (lesson_id, status, started_at, updated_at)
      VALUES (101, 'completed', '2026-11-01T09:00:00.000Z', '2026-11-01T09:30:00.000Z');
    INSERT INTO lesson_progress (lesson_id, status, started_at, updated_at)
      VALUES (102, 'completed', '2026-11-02T09:00:00.000Z', '2026-11-02T09:30:00.000Z');
    INSERT INTO lesson_progress (lesson_id, status, started_at, updated_at)
      VALUES (103, 'completed', '2026-11-03T09:00:00.000Z', '2026-11-03T09:30:00.000Z');
  `)
  return raw
}

const owners = (raw: Database.Database) =>
  raw
    .prepare('SELECT lesson_id AS lesson, user_id AS owner FROM lesson_progress ORDER BY lesson_id')
    .all() as { lesson: number; owner: string | null }[]

describe('migration 503', () => {
  it('is registered in order after everything that shipped before it', () => {
    assertMigrationOrder(MIGRATIONS)
    expect(MIGRATIONS.some((m) => m.id === 503)).toBe(true)
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids).toEqual([...ids].sort((a, b) => a - b))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('attributes a row only where the course has exactly one learner', () => {
    const raw = legacyDb()
    lessonProgressLearnerMigration.up(createMigrationContext(raw as unknown as RawSqliteHandle))
    expect(owners(raw)).toEqual([
      { lesson: 101, owner: 'only-learner' },
      { lesson: 102, owner: null },
      { lesson: 103, owner: null },
    ])
  })

  it('keeps every legacy row: nothing is deleted and nothing is reassigned', () => {
    const raw = legacyDb()
    lessonProgressLearnerMigration.up(createMigrationContext(raw as unknown as RawSqliteHandle))
    const count = raw.prepare('SELECT count(*) AS n FROM lesson_progress').get() as { n: number }
    expect(count.n).toBe(3)
    const statuses = raw.prepare('SELECT status FROM lesson_progress ORDER BY lesson_id').all() as {
      status: string
    }[]
    expect(statuses.map((s) => s.status)).toEqual(['completed', 'completed', 'completed'])
  })

  it('runs twice without changing the result', () => {
    const raw = legacyDb()
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    lessonProgressLearnerMigration.up(ctx)
    const first = owners(raw)
    lessonProgressLearnerMigration.up(ctx)
    expect(owners(raw)).toEqual(first)
  })

  it('makes the key (learner, lesson) and lets the old lessonId-only key go', () => {
    const raw = legacyDb()
    lessonProgressLearnerMigration.up(createMigrationContext(raw as unknown as RawSqliteHandle))

    // Two learners on the same lesson is now allowed.
    const insert = raw.prepare(
      `INSERT INTO lesson_progress (lesson_id, user_id, status, started_at, updated_at)
       VALUES (?, ?, 'completed', '2026-11-04T09:00:00.000Z', '2026-11-04T09:00:00.000Z')`,
    )
    expect(() => insert.run(101, 'second-learner')).not.toThrow()

    // The same learner twice on the same lesson is not.
    expect(() => insert.run(101, 'only-learner')).toThrow(/UNIQUE/)

    // Unattributed rows are distinct from each other, so a legacy NULL row never blocks a real one.
    expect(() => insert.run(102, null)).not.toThrow()
    expect(() => insert.run(102, null)).not.toThrow()
  })

  it('leaves the schema agreeing with the migration: the column exists and the unique index is there', () => {
    const raw = legacyDb()
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    lessonProgressLearnerMigration.up(ctx)
    expect(ctx.hasColumn('lesson_progress', 'user_id')).toBe(true)
    const indexes = raw
      .prepare(
        "SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'lesson_progress'",
      )
      .all() as { name: string; sql: string | null }[]
    const unique = indexes.find((i) => i.name === 'lesson_progress_user_lesson_idx')
    expect(unique?.sql).toMatch(/UNIQUE/i)
    expect(unique?.sql).toMatch(/user_id/)
    const lessonIdx = indexes.find((i) => i.name === 'lesson_progress_lesson_idx')
    expect(lessonIdx?.sql ?? '').not.toMatch(/UNIQUE/i)
  })
})
