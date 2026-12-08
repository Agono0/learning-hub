/**
 * Migration 804: the planner's day documents belong to a seat (#8197).
 *
 * The table was keyed on `key` alone, so the install held at most three rows and every workspace and
 * every seat read and wrote the same ones. The key becomes `(workspace_id, learner_id, key)` with
 * `learner_id` NULL for the install's own seat, and because SQLite treats every NULL as distinct the
 * two shapes need an index each - which is what the last two cases here are for, since a single index
 * over the three columns would silently stop constraining the install's own document.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { plannerDayStoreLearnerMigration } from '../src/migrations/804-planner-day-store-learner'
import { runMigrations } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

/** The table as 525 created it, and as 769 left it with a nullable `workspace_id`. */
function database(options: { withWorkspaceColumn?: boolean } = {}) {
  const withWs = options.withWorkspaceColumn ?? true
  const sqlite = new Database(':memory:')
  sqlite.exec(`CREATE TABLE "planner_day_store" (
    ${withWs ? '"workspace_id" text,' : ''}
    "key" text PRIMARY KEY NOT NULL,
    "value" text NOT NULL,
    "updated_at" text NOT NULL
  );`)
  sqlite.exec(
    `INSERT INTO "planner_day_store" (${withWs ? '"workspace_id", ' : ''}"key", "value", "updated_at")
     VALUES (${withWs ? 'NULL, ' : ''}'guard', '{"from":"22:00","to":"06:00"}', '2026-01-01T00:00:00.000Z');`,
  )
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

const columns = (sqlite: Database.Database) =>
  sqlite.prepare('PRAGMA table_info("planner_day_store")').all() as { name: string; pk: number }[]

const rows = (sqlite: Database.Database) =>
  sqlite
    .prepare('SELECT workspace_id, learner_id, key, value FROM "planner_day_store"')
    .all() as { workspace_id: string | null; learner_id: string | null; key: string; value: string }[]

const indexes = (sqlite: Database.Database) =>
  sqlite
    .prepare(
      `SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'planner_day_store' AND sql IS NOT NULL`,
    )
    .all() as { name: string; sql: string }[]

describe('migration 804, the day store key', () => {
  it('rebuilds the table onto the seat key and keeps the document', () => {
    const { sqlite, raw } = database()
    try {
      expect(runMigrations(raw, [plannerDayStoreLearnerMigration]).applied).toEqual([
        { id: 804, name: 'planner-day-store-learner' },
      ])
      expect(columns(sqlite).map((column) => column.name)).toEqual([
        'id',
        'workspace_id',
        'learner_id',
        'key',
        'value',
        'updated_at',
      ])
      // `key` is no longer the primary key: the row's own id is, so two seats can hold the same key.
      expect(columns(sqlite).find((column) => column.pk === 1)?.name).toBe('id')
      expect(rows(sqlite)).toEqual([
        {
          workspace_id: null,
          learner_id: null,
          key: 'guard',
          value: '{"from":"22:00","to":"06:00"}',
        },
      ])
    } finally {
      sqlite.close()
    }
  })

  it('copies a table that never got the workspace column', () => {
    const { sqlite, raw } = database({ withWorkspaceColumn: false })
    try {
      runMigrations(raw, [plannerDayStoreLearnerMigration])
      expect(rows(sqlite)).toHaveLength(1)
      expect(rows(sqlite)[0]?.learner_id).toBeNull()
    } finally {
      sqlite.close()
    }
  })

  it('creates one partial unique index per shape, and nothing that constrains a NULL learner', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [plannerDayStoreLearnerMigration])
      const sql = indexes(sqlite)
        .map((index) => `${index.name}: ${index.sql}`)
        .join('\n')
      expect(sql).toContain('planner_day_store_own_uq')
      expect(sql).toContain('"workspace_id" IS NULL AND "learner_id" IS NULL')
      expect(sql).toContain('planner_day_store_learner_uq')
      expect(sql).toContain('"learner_id" IS NOT NULL')
    } finally {
      sqlite.close()
    }
  })

  it("holds one document per key for the install, and one per seat, and no more", () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [plannerDayStoreLearnerMigration])
      const insert = (workspace: string | null, learner: string | null) =>
        sqlite
          .prepare(
            `INSERT INTO "planner_day_store" ("workspace_id", "learner_id", "key", "value", "updated_at")
             VALUES (?, ?, 'guard', '{}', '2026-01-02T00:00:00.000Z')`,
          )
          .run(workspace, learner)
      // The row the migration copied already holds the install's guard.
      expect(() => insert(null, null)).toThrow(/UNIQUE/)
      // Two seats in the same workspace, and one in another, each get their own.
      expect(() => insert('ws-a', 'actor-a')).not.toThrow()
      expect(() => insert('ws-a', 'actor-b')).not.toThrow()
      expect(() => insert('ws-b', 'actor-a')).not.toThrow()
      // The same seat writing the same key twice is the case the index exists to refuse.
      expect(() => insert('ws-a', 'actor-a')).toThrow(/UNIQUE/)
    } finally {
      sqlite.close()
    }
  })

  it('does nothing on a second run, and nothing on a table that already carries the column', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [plannerDayStoreLearnerMigration])
      expect(runMigrations(raw, [plannerDayStoreLearnerMigration]).applied).toEqual([])
      expect(rows(sqlite)).toHaveLength(1)
    } finally {
      sqlite.close()
    }
  })
})
