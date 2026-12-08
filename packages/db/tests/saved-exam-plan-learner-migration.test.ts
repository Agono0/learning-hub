/**
 * Migration 805: the saved exam plan belongs to a seat (#8213).
 *
 * The table was keyed on the exam alone, so on a workspace-shared exam date a second member's
 * regenerate replaced the first member's saved plan and its acceptance with it. The row takes a
 * `learner_id`, NULL for the install's own seat, and the exam key splits into two partial unique
 * indexes - which is what the last cases here are for, since a single index over the pair would stop
 * constraining the install's own rows and let a second save for one exam through.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { savedExamPlanLearnerMigration } from '../src/migrations/805-saved-exam-plan-learner'
import { runMigrations } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

/** The table as 352 created it, with the row a one-seat install already has. */
function database() {
  const sqlite = new Database(':memory:')
  sqlite.exec(`CREATE TABLE "saved_exam_plans" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "exam_id" INTEGER NOT NULL,
    "computed_at" TEXT NOT NULL,
    "assumptions_json" TEXT NOT NULL,
    "accepted_at" TEXT
  );`)
  sqlite.exec(
    `CREATE UNIQUE INDEX "saved_exam_plans_exam_uq" ON "saved_exam_plans" ("exam_id");`,
  )
  sqlite.exec(
    `INSERT INTO "saved_exam_plans" ("exam_id", "computed_at", "assumptions_json", "accepted_at")
     VALUES (7, '2026-12-01T09:00:00.000Z', '{"plannedReviews":120}', '2026-12-01T10:00:00.000Z');`,
  )
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

const columns = (sqlite: Database.Database) =>
  sqlite.prepare('PRAGMA table_info("saved_exam_plans")').all() as { name: string }[]

const rows = (sqlite: Database.Database) =>
  sqlite
    .prepare('SELECT exam_id, learner_id, computed_at, accepted_at FROM "saved_exam_plans"')
    .all() as {
    exam_id: number
    learner_id: string | null
    computed_at: string
    accepted_at: string | null
  }[]

const indexes = (sqlite: Database.Database) =>
  sqlite
    .prepare(
      `SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'saved_exam_plans' AND sql IS NOT NULL`,
    )
    .all() as { name: string; sql: string }[]

describe('migration 805, the saved plan key', () => {
  it('adds the seat and keeps the row the install already had', () => {
    const { sqlite, raw } = database()
    try {
      expect(runMigrations(raw, [savedExamPlanLearnerMigration]).applied).toEqual([
        { id: 805, name: 'saved-exam-plan-learner' },
      ])
      expect(columns(sqlite).map((column) => column.name)).toContain('learner_id')
      // No backfill: the row predates the column and stays the install's own, with its acceptance.
      expect(rows(sqlite)).toEqual([
        {
          exam_id: 7,
          learner_id: null,
          computed_at: '2026-12-01T09:00:00.000Z',
          accepted_at: '2026-12-01T10:00:00.000Z',
        },
      ])
    } finally {
      sqlite.close()
    }
  })

  it('splits the exam key into one partial unique index per shape', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [savedExamPlanLearnerMigration])
      const sql = indexes(sqlite)
        .map((index) => `${index.name}: ${index.sql}`)
        .join('\n')
      expect(sql).toContain('saved_exam_plans_exam_uq')
      expect(sql).toContain('"learner_id" IS NULL')
      expect(sql).toContain('saved_exam_plans_learner_uq')
      expect(sql).toContain('"learner_id" IS NOT NULL')
    } finally {
      sqlite.close()
    }
  })

  it('holds one plan per exam for the install and one per seat, and no more', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [savedExamPlanLearnerMigration])
      const insert = (learner: string | null) =>
        sqlite
          .prepare(
            `INSERT INTO "saved_exam_plans" ("exam_id", "learner_id", "computed_at", "assumptions_json")
             VALUES (7, ?, '2026-12-02T09:00:00.000Z', '{}')`,
          )
          .run(learner)
      // The copied row already holds the install's plan for exam 7.
      expect(() => insert(null)).toThrow(/UNIQUE/)
      // Two members on the same shared exam date each get their own plan.
      expect(() => insert('actor-a')).not.toThrow()
      expect(() => insert('actor-b')).not.toThrow()
      // The same seat saving twice is what the upsert handles, not a second row.
      expect(() => insert('actor-a')).toThrow(/UNIQUE/)
    } finally {
      sqlite.close()
    }
  })

  it('does nothing on a second run, and nothing on a table that already has the column', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [savedExamPlanLearnerMigration])
      expect(runMigrations(raw, [savedExamPlanLearnerMigration]).applied).toEqual([])
      expect(rows(sqlite)).toHaveLength(1)
    } finally {
      sqlite.close()
    }
  })
})
