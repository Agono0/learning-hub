/**
 * Migration 806: an accepted exam plan belongs to a seat (#8212).
 *
 * The table carried a unique index on the exam alone, so on a workspace-shared exam date the first
 * member to accept used up the acceptance and every other member was refused with that member's date.
 * The row takes a `learner_id`, NULL for the install's own seat, and the exam key splits into two
 * partial unique indexes - the last cases here are the reason a single index over the pair is not
 * enough.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { examPlanAcceptLearnerMigration } from '../src/migrations/806-exam-plan-accept-learner'
import { runMigrations } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

/** The table as 351 created it, with the row a one-seat install already has. */
function database() {
  const sqlite = new Database(':memory:')
  sqlite.exec(`CREATE TABLE "exam_plan_accepts" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "exam_id" INTEGER NOT NULL,
    "exam_title" TEXT NOT NULL,
    "accepted_at" TEXT NOT NULL,
    "block_count" INTEGER NOT NULL,
    "total_minutes" INTEGER NOT NULL,
    "planned_reviews" INTEGER NOT NULL
  );`)
  sqlite.exec(`CREATE UNIQUE INDEX "exam_plan_accepts_exam_uq" ON "exam_plan_accepts" ("exam_id");`)
  sqlite.exec(
    `INSERT INTO "exam_plan_accepts" ("exam_id", "exam_title", "accepted_at", "block_count", "total_minutes", "planned_reviews")
     VALUES (9, 'Biology final', '2026-12-01T09:00:00.000Z', 4, 120, 40);`,
  )
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

const columns = (sqlite: Database.Database) =>
  sqlite.prepare('PRAGMA table_info("exam_plan_accepts")').all() as { name: string }[]

const rows = (sqlite: Database.Database) =>
  sqlite
    .prepare('SELECT exam_id, learner_id, accepted_at, block_count FROM "exam_plan_accepts"')
    .all() as {
    exam_id: number
    learner_id: string | null
    accepted_at: string
    block_count: number
  }[]

const indexes = (sqlite: Database.Database) =>
  sqlite
    .prepare(
      `SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'exam_plan_accepts' AND sql IS NOT NULL`,
    )
    .all() as { name: string; sql: string }[]

describe('migration 806, the acceptance key', () => {
  it('adds the seat and keeps the acceptance the install already had', () => {
    const { sqlite, raw } = database()
    try {
      expect(runMigrations(raw, [examPlanAcceptLearnerMigration]).applied).toEqual([
        { id: 806, name: 'exam-plan-accept-learner' },
      ])
      expect(columns(sqlite).map((column) => column.name)).toContain('learner_id')
      // No backfill: the row predates the column and cannot say who accepted, so it stays the
      // install's own rather than being given to a member by guess.
      expect(rows(sqlite)).toEqual([
        {
          exam_id: 9,
          learner_id: null,
          accepted_at: '2026-12-01T09:00:00.000Z',
          block_count: 4,
        },
      ])
    } finally {
      sqlite.close()
    }
  })

  it('splits the exam key into one partial unique index per shape', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [examPlanAcceptLearnerMigration])
      const sql = indexes(sqlite)
        .map((index) => `${index.name}: ${index.sql}`)
        .join('\n')
      expect(sql).toContain('exam_plan_accepts_exam_uq')
      expect(sql).toContain('"learner_id" IS NULL')
      expect(sql).toContain('exam_plan_accepts_learner_uq')
      expect(sql).toContain('"learner_id" IS NOT NULL')
    } finally {
      sqlite.close()
    }
  })

  it('holds one acceptance per exam for the install and one per seat, and no more', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [examPlanAcceptLearnerMigration])
      const insert = (learner: string | null) =>
        sqlite
          .prepare(
            `INSERT INTO "exam_plan_accepts" ("exam_id", "learner_id", "exam_title", "accepted_at", "block_count", "total_minutes", "planned_reviews")
             VALUES (9, ?, 'Biology final', '2026-12-02T09:00:00.000Z', 2, 60, 20)`,
          )
          .run(learner)
      // The copied row already holds the install's acceptance for exam 9.
      expect(() => insert(null)).toThrow(/UNIQUE/)
      // Two members on the same shared exam date each accept it.
      expect(() => insert('actor-a')).not.toThrow()
      expect(() => insert('actor-b')).not.toThrow()
      // The same seat accepting twice is what the route refuses, not a second row.
      expect(() => insert('actor-a')).toThrow(/UNIQUE/)
    } finally {
      sqlite.close()
    }
  })

  it('does nothing on a second run, and nothing on a table that already has the column', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [examPlanAcceptLearnerMigration])
      expect(runMigrations(raw, [examPlanAcceptLearnerMigration]).applied).toEqual([])
      expect(rows(sqlite)).toHaveLength(1)
    } finally {
      sqlite.close()
    }
  })
})
