/**
 * Migration 807: a planned block belongs to a seat (#8209).
 *
 * Both of the table's unique indexes were global, so a second seat's 09:00 block was refused at the
 * index and an imported file's UID collided across seats. The row takes a `learner_id` and each rule
 * splits into an install-shape index and a per-seat one - the cases below are why one index over the
 * pair is not enough.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { plannedBlockLearnerMigration } from '../src/migrations/807-planned-block-learner'
import { runMigrations } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

/** The table as 350 and 769 left it, with one block the install already planned. */
function database() {
  const sqlite = new Database(':memory:')
  sqlite.exec(`CREATE TABLE "planned_blocks" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "workspace_id" TEXT,
    "date" TEXT NOT NULL,
    "start_minute" INTEGER NOT NULL,
    "end_minute" INTEGER NOT NULL,
    "minutes" INTEGER NOT NULL,
    "course_id" INTEGER,
    "exam_id" INTEGER,
    "label" TEXT NOT NULL,
    "source" TEXT,
    "source_uid" TEXT,
    "planning_zone" TEXT,
    "device_offset_minutes" INTEGER,
    "moved_from_date" TEXT,
    "moved_from_start_minute" INTEGER,
    "moved_at" TEXT,
    "status" TEXT,
    "partial_seconds" INTEGER,
    "actual_seconds" INTEGER,
    "created_at" TEXT NOT NULL
  );`)
  sqlite.exec(
    `CREATE UNIQUE INDEX "planned_blocks_date_start_idx" ON "planned_blocks" ("date", "start_minute");`,
  )
  sqlite.exec(
    `CREATE UNIQUE INDEX "planned_blocks_source_uid_idx" ON "planned_blocks" ("source_uid");`,
  )
  sqlite.exec(
    `INSERT INTO "planned_blocks" ("date", "start_minute", "end_minute", "minutes", "label", "source_uid", "created_at")
     VALUES ('2026-12-07', 540, 570, 30, 'Biology', 'uid-1', '2026-12-01T00:00:00.000Z');`,
  )
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

const columns = (sqlite: Database.Database) =>
  sqlite.prepare('PRAGMA table_info("planned_blocks")').all() as { name: string }[]

const rows = (sqlite: Database.Database) =>
  sqlite
    .prepare('SELECT date, start_minute, learner_id, source_uid FROM "planned_blocks"')
    .all() as {
    date: string
    start_minute: number
    learner_id: string | null
    source_uid: string | null
  }[]

const indexes = (sqlite: Database.Database) =>
  sqlite
    .prepare(
      `SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'planned_blocks' AND sql IS NOT NULL`,
    )
    .all() as { name: string; sql: string }[]

describe('migration 807, the block seat', () => {
  it('adds the seat and keeps the block the install already planned', () => {
    const { sqlite, raw } = database()
    try {
      expect(runMigrations(raw, [plannedBlockLearnerMigration]).applied).toEqual([
        { id: 807, name: 'planned-block-learner' },
      ])
      expect(columns(sqlite).map((column) => column.name)).toContain('learner_id')
      expect(rows(sqlite)).toEqual([
        { date: '2026-12-07', start_minute: 540, learner_id: null, source_uid: 'uid-1' },
      ])
    } finally {
      sqlite.close()
    }
  })

  it('splits both rules into an install index and a per-seat one', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [plannedBlockLearnerMigration])
      const sql = indexes(sqlite)
        .map((index) => `${index.name}: ${index.sql}`)
        .join('\n')
      expect(sql).toContain('planned_blocks_date_start_idx')
      expect(sql).toContain('planned_blocks_learner_date_start_uq')
      expect(sql).toContain('planned_blocks_source_uid_idx')
      expect(sql).toContain('planned_blocks_learner_source_uid_uq')
      expect(sql).toContain('"learner_id" IS NULL AND "workspace_id" IS NULL')
      expect(sql).toContain('"learner_id" IS NOT NULL')
    } finally {
      sqlite.close()
    }
  })

  it('lets two seats plan the same slot and import the same file, and still refuses one seat twice', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [plannedBlockLearnerMigration])
      const insert = (workspace: string | null, learner: string | null, uid: string) =>
        sqlite
          .prepare(
            `INSERT INTO "planned_blocks" ("workspace_id", "learner_id", "date", "start_minute", "end_minute", "minutes", "label", "source_uid", "created_at")
             VALUES (?, ?, '2026-12-07', 540, 570, 30, 'Biology', ?, '2026-12-02T00:00:00.000Z')`,
          )
          .run(workspace, learner, uid)
      // The copied row already holds the install's 09:00 block and its UID.
      expect(() => insert(null, null, 'uid-2')).toThrow(/UNIQUE/)
      expect(() => insert(null, null, 'uid-1')).toThrow(/UNIQUE/)
      // Two members, same day, same slot, same imported UID: each is their own.
      expect(() => insert('ws-a', 'actor-a', 'uid-1')).not.toThrow()
      expect(() => insert('ws-a', 'actor-b', 'uid-1')).not.toThrow()
      // And one seat cannot double-book its own slot.
      expect(() => insert('ws-a', 'actor-a', 'uid-3')).toThrow(/UNIQUE/)
    } finally {
      sqlite.close()
    }
  })

  it('does nothing on a second run, and nothing on a table that already has the column', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [plannedBlockLearnerMigration])
      expect(runMigrations(raw, [plannedBlockLearnerMigration]).applied).toEqual([])
      expect(rows(sqlite)).toHaveLength(1)
    } finally {
      sqlite.close()
    }
  })
})
