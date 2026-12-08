/**
 * Migration 808: the friction log and the habit ticks belong to a person (#8244).
 *
 * `friction_events` has one join it can be attributed by - the focus session the gate fired inside -
 * and `habit_logs` has none. Both cases are here, including the three conditions that leave a friction
 * row NULL, because a guess would put one person's reflection in another person's log.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { personalActivityOwnerMigration } from '../src/migrations/808-personal-activity-owner'
import { runMigrations } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

function database() {
  const sqlite = new Database(':memory:')
  sqlite.exec(`CREATE TABLE "focus_sessions" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "started_at" TEXT NOT NULL,
    "planned_minutes" INTEGER NOT NULL,
    "actor_id" TEXT
  );`)
  sqlite.exec(`CREATE TABLE "friction_events" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "trigger" TEXT NOT NULL,
    "delay_sec" INTEGER NOT NULL DEFAULT 10,
    "reflection" TEXT,
    "proceeded" INTEGER NOT NULL DEFAULT 0,
    "session_id" INTEGER,
    "created_at" TEXT NOT NULL
  );`)
  sqlite.exec(`CREATE TABLE "habit_logs" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "habit_id" INTEGER NOT NULL,
    "date" TEXT NOT NULL,
    "note" TEXT,
    "created_at" TEXT NOT NULL
  );`)
  sqlite.exec(
    `INSERT INTO "focus_sessions" ("started_at", "planned_minutes", "actor_id")
     VALUES ('2026-12-01T09:00:00.000Z', 25, 'actor-a'), ('2026-12-01T10:00:00.000Z', 25, NULL);`,
  )
  sqlite.exec(
    `INSERT INTO "friction_events" ("trigger", "reflection", "session_id", "created_at") VALUES
       ('relapse', 'answer email', 1, '2026-12-01T09:10:00.000Z'),
       ('relapse', 'no session', NULL, '2026-12-01T09:20:00.000Z'),
       ('relapse', 'session gone', 99, '2026-12-01T09:30:00.000Z'),
       ('relapse', 'session has no actor', 2, '2026-12-01T09:40:00.000Z');`,
  )
  sqlite.exec(
    `INSERT INTO "habit_logs" ("habit_id", "date", "created_at")
     VALUES (1, '2026-12-01', '2026-12-01T09:00:00.000Z');`,
  )
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

const columns = (sqlite: Database.Database, table: string) =>
  sqlite.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[]

describe('migration 808, the personal-activity owner', () => {
  it('adds both columns and attributes the friction row its session can name', () => {
    const { sqlite, raw } = database()
    try {
      expect(runMigrations(raw, [personalActivityOwnerMigration]).applied).toEqual([
        { id: 808, name: 'personal-activity-owner' },
      ])
      expect(columns(sqlite, 'friction_events').map((c) => c.name)).toContain('actor_id')
      expect(columns(sqlite, 'habit_logs').map((c) => c.name)).toContain('actor_id')
      const rows = sqlite
        .prepare('SELECT actor_id FROM "friction_events" ORDER BY id')
        .all() as { actor_id: string | null }[]
      expect(rows.map((r) => r.actor_id)).toEqual(['actor-a', null, null, null])
    } finally {
      sqlite.close()
    }
  })

  it('leaves every habit tick unattributed, because nothing can say whose it was', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [personalActivityOwnerMigration])
      const rows = sqlite.prepare('SELECT actor_id FROM "habit_logs"').all() as {
        actor_id: string | null
      }[]
      expect(rows).toEqual([{ actor_id: null }])
    } finally {
      sqlite.close()
    }
  })

  it('does nothing on a second run, and nothing on tables that already have the column', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [personalActivityOwnerMigration])
      expect(runMigrations(raw, [personalActivityOwnerMigration]).applied).toEqual([])
      const count = sqlite.prepare('SELECT count(*) AS n FROM "friction_events"').get() as {
        n: number
      }
      expect(count.n).toBe(4)
    } finally {
      sqlite.close()
    }
  })
})
