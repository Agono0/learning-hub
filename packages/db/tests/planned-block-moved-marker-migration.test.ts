/**
 * Migration 763: a block a person moved can say which day and slot the template put it on (#5598).
 *
 * Three nullable columns on `planned_blocks`. The interesting half is what it does to rows that
 * already exist: every one of them keeps NULL in all three, no row is rewritten, and nothing needs a
 * default. A database that already has the columns - a fresh one, built from the schema - is left
 * alone by it.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import {
  MIGRATIONS,
  assertMigrationOrder,
  createMigrationContext,
  runMigrations,
} from '../src/migrations'
import { plannedBlockMovedMarkerMigration } from '../src/migrations/763-planned-block-moved-marker'
import { ensureSchemaTables } from '../src/schema-ddl'
import type { RawSqliteHandle } from '../src/index'

/** `planned_blocks` as it stood before this migration, with two rows a rebuild placed. */
const OLD_TABLE = `
  CREATE TABLE planned_blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    date TEXT NOT NULL,
    planning_zone TEXT,
    device_offset_minutes INTEGER,
    start_minute INTEGER NOT NULL,
    end_minute INTEGER NOT NULL,
    minutes INTEGER NOT NULL,
    course_id INTEGER,
    exam_id INTEGER,
    label TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'study-plan',
    source_uid TEXT,
    status TEXT,
    partial_seconds INTEGER,
    actual_seconds INTEGER,
    created_at TEXT NOT NULL
  );
  INSERT INTO planned_blocks (date, start_minute, end_minute, minutes, label, created_at, status)
    VALUES ('2026-03-10', 540, 600, 60, 'Physics', 'a', 'done'),
           ('2026-03-11', 600, 660, 60, 'Chemistry', 'b', NULL);
`

function oldDatabase(): Database.Database {
  const db = new Database(':memory:')
  db.exec(OLD_TABLE)
  return db
}

const run = (db: Database.Database) =>
  plannedBlockMovedMarkerMigration.up(createMigrationContext(db as unknown as RawSqliteHandle))

const columns = (db: Database.Database) =>
  (db.pragma('table_info(planned_blocks)') as { name: string }[]).map((c) => c.name)

/**
 * A database that has run every migration but this one: the state an installed copy is in, where
 * 763 is the only step left. It records the ids above 763 as well, so a migration main lands after
 * this branch was written does not turn this case red.
 */
function everythingButThisOne(db: Database.Database) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)`)
  const record = db.prepare('INSERT INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)')
  for (const m of MIGRATIONS) if (m.id !== 763) record.run(m.id, m.name, 'before')
}

describe('migration 763, the moved-block marker', () => {
  it('is registered in order at 763', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.some((m) => m.id === 763 && m.name === 'planned-block-moved-marker')).toBe(
      true,
    )
  })

  it('adds the three columns and leaves every existing row as it was', () => {
    const db = oldDatabase()
    run(db)
    expect(columns(db)).toEqual(
      expect.arrayContaining(['moved_from_date', 'moved_from_start_minute', 'moved_at']),
    )
    expect(db.prepare('SELECT * FROM planned_blocks ORDER BY id').all()).toEqual([
      expect.objectContaining({
        id: 1,
        date: '2026-03-10',
        start_minute: 540,
        label: 'Physics',
        status: 'done',
        moved_from_date: null,
        moved_from_start_minute: null,
        moved_at: null,
      }),
      expect.objectContaining({
        id: 2,
        date: '2026-03-11',
        start_minute: 600,
        label: 'Chemistry',
        moved_from_date: null,
        moved_from_start_minute: null,
        moved_at: null,
      }),
    ])
  })

  it('is idempotent', () => {
    const db = oldDatabase()
    run(db)
    expect(() => run(db)).not.toThrow()
    expect(columns(db).filter((name) => name === 'moved_from_date')).toHaveLength(1)
  })

  it('applies as the only pending step on a database that has everything else', () => {
    const db = oldDatabase()
    everythingButThisOne(db)
    const report = runMigrations(db as unknown as RawSqliteHandle, MIGRATIONS)
    expect(report.applied.map((m) => m.id)).toEqual([763])
    // The ledger reports the highest id it holds, which is whatever main's newest migration is.
    expect(report.version).toBe(Math.max(...MIGRATIONS.map((m) => m.id)))
    expect(columns(db)).toEqual(
      expect.arrayContaining(['moved_from_date', 'moved_from_start_minute', 'moved_at']),
    )
    const rows = db.prepare('SELECT moved_from_date, moved_at FROM planned_blocks').all()
    expect(rows).toEqual([
      { moved_from_date: null, moved_at: null },
      { moved_from_date: null, moved_at: null },
    ])
  })

  it('changes nothing on a fresh database, which the schema already builds with the columns', () => {
    const db = new Database(':memory:')
    const raw = db as unknown as RawSqliteHandle
    ensureSchemaTables(raw)
    expect(columns(db)).toEqual(
      expect.arrayContaining(['moved_from_date', 'moved_from_start_minute', 'moved_at']),
    )
    expect(() => runMigrations(raw, MIGRATIONS)).not.toThrow()
    expect(columns(db)).toEqual(
      expect.arrayContaining(['moved_from_date', 'moved_from_start_minute', 'moved_at']),
    )
  })
})
