/**
 * Whole-DB backup/restore tests: backupAll envelope shape, restore round-trip
 * (row-for-row equality incl. append-only ids), zod validation and atomicity
 * (a restore that violates FKs must leave the database untouched).
 *
 * Uses throwaway :memory: databases built from the real schema DDL — the app
 * database itself is never opened for writing.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { initDb, type RawSqliteHandle } from '../src/index'
import {
  backupAll,
  restoreAll,
  BACKUP_EXCLUDED_TABLES,
  BACKUP_VERSION,
  KNOWN_TABLES,
  type BackupFile,
} from '../src/backup'
import { ValidationError } from '../src/review-service'

// Hermetic DDL source: the canonical schema bootstrapped in memory through the
// production initDb pipeline. Never open the developer database
// (data/learning-hub.db) from tests — parallel vitest workers opening it
// concurrently race on the WAL sidecar files and intermittently fail with
// SQLITE_IOERR on Windows (zero-mutation invariant, docs/TEST_INFRA.md).
let ddlSource: RawSqliteHandle
beforeAll(async () => {
  ddlSource = (await initDb({ path: ':memory:' })).$client
})

/** Fresh schema-complete :memory: database (DDL copied from the app DB). */
function createTestDb(): Database.Database {
  const sqlite = new Database(':memory:')
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')
  // Regular tables only — FTS5 shadow tables are created by the 003 migration
  // (their internal _data/_idx/_content tables are reserved names that cannot
  // be cloned here; the source-table triggers rebuild them from the restored
  // rows).
  const ddls = ddlSource
    .prepare(
      "SELECT sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'fts_%' AND sql IS NOT NULL",
    )
    .all() as { sql: string }[]
  for (const { sql } of ddls) sqlite.exec(sql)
  return sqlite
}

/**
 * Tables that exist in the database but are deliberately not in a backup.
 *
 * `schema_ensure_stamp` records the shape the schema was last ensured at (client.ts). It is not a
 * drizzle schema table, so `KNOWN_TABLES` leaves it out of a backup and a restore refuses a backup
 * that names it. That is a decision, not an omission: backing it up would be harmless, but
 * restoring a stamp from another database would tell the app the schema is already ensured when it
 * is not, and a restore would then fail in a way nobody can diagnose.
 */
const NOT_BACKED_UP = ['schema_ensure_stamp']

/**
 * The tables a backup is expected to carry: the schema's own tables.
 *
 * `schema_ensure_stamp` is left out on purpose. It is not data - client.ts (SCHEMA_STAMP_TABLE)
 * writes the shape it last ensured into that one row - and a restore re-ensures the schema rather
 * than trusting a stamp copied from another machine, so the backup does not carry it.
 */
const TABLES = (db: Database.Database): string[] =>
  (
    db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'fts_%'",
      )
      .all() as { name: string }[]
  ).map((r) => r.name)

/** Every table in the database except the ones backups deliberately leave out. */
const BACKED_UP_TABLES = (db: Database.Database): string[] =>
  TABLES(db)
    .filter((name) => !BACKUP_EXCLUDED_TABLES.includes(name))
    .sort()

/** Seed a representative slice: content tables, FK chain, append-only events. */
function seed(db: Database.Database): void {
  db.prepare(
    "INSERT INTO user_settings (id, theme, desired_retention, updated_at) VALUES ('default', 'dark', 0.9, '2026-01-01T00:00:00.000Z')",
  ).run()
  db.prepare(
    "INSERT INTO decks (id, name, description, created_at) VALUES (1, 'Backup Deck', 'seeded', '2026-01-01T00:00:00.000Z')",
  ).run()
  db.prepare(
    "INSERT INTO cards (id, deck_id, type, content, tags, due, created_at) VALUES (1, 1, 'basic', ?, ?, '2026-01-02T00:00:00.000Z', '2026-01-01T00:00:00.000Z')",
  ).run(JSON.stringify({ basic: { front: 'Q1', back: 'A1' } }), JSON.stringify(['geo']))
  db.prepare(
    "INSERT INTO cards (id, deck_id, type, content, tags, due, created_at) VALUES (2, 1, 'cloze', ?, '[]', '2026-01-03T00:00:00.000Z', '2026-01-01T00:00:00.000Z')",
  ).run(
    JSON.stringify({ cloze: { text: 'The {{c1::sun}} is hot.', answers: ['sun'], mode: 'basic' } }),
  )
  // append-only events with meaningful ids
  db.prepare(
    "INSERT INTO revlog (id, card_id, rating, state, elapsed_days, scheduled_days, time_ms, confidence, reviewed_at) VALUES (1700000000001, 1, 3, 2, 1, 3, 4200, 1, '2026-01-02T00:00:00.000Z')",
  ).run()
  db.prepare(
    "INSERT INTO xp_events (id, source, amount, created_at) VALUES (101, 'review', 10, '2026-01-02T00:00:00.000Z')",
  ).run()
  db.prepare(
    "INSERT INTO elo_events (id, skill_id, rating_before, rating_after, outcome, created_at) VALUES (7, NULL, 1000, 1016, 1.0, '2026-01-02T00:00:00.000Z')",
  ).run()
  // FK chain track → course → unit → lesson, and habit_logs (FK without cascade)
  db.prepare(
    "INSERT INTO tracks (id, title, created_at) VALUES (1, 'Math', '2026-01-01T00:00:00.000Z')",
  ).run()
  db.prepare(
    "INSERT INTO courses (id, track_id, title, created_at) VALUES (1, 1, 'Algebra', '2026-01-01T00:00:00.000Z')",
  ).run()
  db.prepare("INSERT INTO units (id, course_id, title) VALUES (1, 1, 'Linear equations')").run()
  db.prepare(
    "INSERT INTO lessons (id, unit_id, title, type, created_at) VALUES (1, 1, 'Solve for x', 'concept', '2026-01-01T00:00:00.000Z')",
  ).run()
  db.prepare(
    "INSERT INTO habits (id, name, created_at) VALUES (1, 'Read 20 pages', '2026-01-01T00:00:00.000Z')",
  ).run()
  db.prepare(
    "INSERT INTO habit_logs (id, habit_id, date, created_at) VALUES (1, 1, '2026-01-02', '2026-01-02T00:00:00.000Z')",
  ).run()
}

/** Snapshot every table as raw rows (independent of backupAll for comparison). */
function rawSnapshot(db: Database.Database): Record<string, Record<string, unknown>[]> {
  const out: Record<string, Record<string, unknown>[]> = {}
  for (const name of TABLES(db)) {
    out[name] = db.prepare(`SELECT * FROM "${name}"`).all() as Record<string, unknown>[]
  }
  return out
}

describe('backupAll', () => {
  it('produces the {version, exportedAt, tables} envelope covering every table', () => {
    const db = createTestDb()
    seed(db)
    const backup = backupAll(db)
    expect(backup.version).toBe(BACKUP_VERSION)
    expect(new Date(backup.exportedAt).toString()).not.toBe('Invalid Date')
    expect(Object.keys(backup.tables).sort()).toEqual(BACKED_UP_TABLES(db))
    expect(backup.tables['decks']).toHaveLength(1)
    expect(backup.tables['cards']).toHaveLength(2)
    // JSON columns come back as their stored TEXT — lossless for reinsertion
    expect(backup.tables['cards']![0]).toMatchObject({ id: 1, deck_id: 1, type: 'basic' })
    expect(backup.tables['cards']![0]!['content']).toBe(
      JSON.stringify({ basic: { front: 'Q1', back: 'A1' } }),
    )
    db.close()
  })

  it('leaves out the schema stamp, and a restore refuses a backup that names it', () => {
    const db = createTestDb()
    const backup = backupAll(db)
    for (const name of NOT_BACKED_UP) {
      expect(backup.tables).not.toHaveProperty(name)
      expect(() => restoreAll({ ...backup, tables: { [name]: [] } }, db)).toThrow(ValidationError)
    }
    db.close()
  })

  it('works on an empty database (all tables present, all empty)', () => {
    const db = createTestDb()
    const backup = backupAll(db)
    expect(Object.keys(backup.tables).sort()).toEqual(BACKED_UP_TABLES(db))
    expect(Object.values(backup.tables).every((rows) => rows.length === 0)).toBe(true)
    db.close()
  })

  it('leaves out exactly the tables it names as bookkeeping, and nothing else', () => {
    const db = createTestDb()
    const backedUp = Object.keys(backupAll(db).tables)
    const absent = TABLES(db)
      .filter((name) => !backedUp.includes(name))
      .sort()
    expect(absent).toEqual([...BACKUP_EXCLUDED_TABLES].sort())
    // Naming a schema table as bookkeeping would drop user data from every backup.
    expect([...BACKUP_EXCLUDED_TABLES].filter((name) => KNOWN_TABLES.has(name))).toEqual([])
    db.close()
  })

  it('refuses a database with a runtime table nothing classifies, instead of backing it up short', () => {
    const db = createTestDb()
    db.exec('CREATE TABLE runtime_only_thing (id integer primary key)')
    expect(() => backupAll(db)).toThrow(/not classified for backup|nothing classifies/)
    db.close()
  })
})

describe('restoreAll (round-trip)', () => {
  it('restores row-for-row into an empty database, preserving ids of append-only tables', () => {
    const source = createTestDb()
    seed(source)
    const backup: BackupFile = backupAll(source)

    const target = createTestDb()
    const result = restoreAll(backup, target)
    expect(result.tables).toBe(Object.keys(backup.tables).length)
    expect(result.rows).toBe(Object.values(backup.tables).reduce((n, rows) => n + rows.length, 0))

    // every table matches the source byte-for-byte
    const expected = rawSnapshot(source)
    expect(rawSnapshot(target)).toEqual(expected)

    // append-only ids preserved explicitly
    const revlogIds = (
      target.prepare('SELECT id FROM revlog ORDER BY id').all() as { id: number }[]
    ).map((r) => r.id)
    expect(revlogIds).toEqual([1700000000001])
    expect((target.prepare('SELECT id FROM xp_events').get() as { id: number }).id).toBe(101)
    expect((target.prepare('SELECT id FROM elo_events').get() as { id: number }).id).toBe(7)
    // AUTOINCREMENT counters continue after the restored max(id)
    target
      .prepare(
        "INSERT INTO xp_events (source, amount, created_at) VALUES ('review', 5, '2026-01-03T00:00:00.000Z')",
      )
      .run()
    expect((target.prepare('SELECT max(id) as id FROM xp_events').get() as { id: number }).id).toBe(
      102,
    )

    source.close()
    target.close()
  })

  it('restores over an existing (dirty) database: truncate + reinsert', () => {
    const source = createTestDb()
    seed(source)
    const backup = backupAll(source)

    const target = createTestDb()
    seed(target)
    // corrupt the target
    target
      .prepare('UPDATE cards SET content = \'{"basic":{"front":"WRONG","back":"X"}}\' WHERE id = 1')
      .run()
    target
      .prepare(
        "INSERT INTO decks (name, created_at) VALUES ('Extra Deck', '2026-01-04T00:00:00.000Z')",
      )
      .run()

    restoreAll(backup, target)
    expect(rawSnapshot(target)).toEqual(rawSnapshot(source))
    source.close()
    target.close()
  })

  it('empties tables absent from the backup (whole-DB restore semantics)', () => {
    const db = createTestDb()
    seed(db)
    const backup = backupAll(db)
    const partial: BackupFile = {
      version: backup.version,
      exportedAt: backup.exportedAt,
      tables: { decks: backup.tables['decks']! },
    }
    restoreAll(partial, db)
    expect(db.prepare('SELECT count(*) as c FROM cards').get() as { c: number }).toEqual({ c: 0 })
    expect(db.prepare('SELECT count(*) as c FROM revlog').get() as { c: number }).toEqual({ c: 0 })
    expect(db.prepare('SELECT count(*) as c FROM decks').get() as { c: number }).toEqual({ c: 1 })
    db.close()
  })

  it('rejects malformed envelopes, unknown tables and unknown columns (ValidationError)', () => {
    const db = createTestDb()
    expect(() => restoreAll({ version: 1, exportedAt: 'x' }, db)).toThrow(ValidationError)
    expect(() =>
      restoreAll({ version: 1, exportedAt: 'x', tables: { not_a_table: [] } }, db),
    ).toThrow(/unknown table/)
    expect(() =>
      restoreAll(
        { version: 1, exportedAt: 'x', tables: { decks: [{ id: 1, name: 'D', bogus_col: 1 }] } },
        db,
      ),
    ).toThrow(/unknown column/)
    db.close()
  })

  it('is atomic: an FK-violating backup rolls back and leaves the database untouched', () => {
    const db = createTestDb()
    seed(db)
    const backup = backupAll(db)
    const before = rawSnapshot(db)

    // hand-craft a card referencing a deck id that does not exist in the backup
    const bad = structuredClone(backup)
    delete bad.checksum // hand-crafted file: this test targets FK atomicity, not the integrity check
    ;(bad.tables['cards'] as Record<string, unknown>[])[0]!['deck_id'] = 9999
    expect(() => restoreAll(bad, db)).toThrow(/FOREIGN KEY/)

    expect(rawSnapshot(db)).toEqual(before)
    db.close()
  })
})
