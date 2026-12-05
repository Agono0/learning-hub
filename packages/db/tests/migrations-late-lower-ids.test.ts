/**
 * Regression for PR #342: three migrations (118 quote-language-hidden,
 * 119 agenda-skips, 124 focus-pin-attempts) were registered AFTER higher ids
 * had already shipped. The runner applies by "is this id recorded yet", so a
 * database that predates those three must still get them on the next open,
 * and the ids it already recorded must never run again.
 *
 * The registry is the source of the ids, so this test also holds after the
 * merge with main brings 130 and 131 in: it never hardcodes what the higher
 * ids are, only that whatever is above the late three is not re-applied.
 *
 * Tables come from the caller here, not from the registry: migrations only
 * bring existing tables up to schema.ts, and a fresh database is created from
 * schema.ts by drizzle-kit push / the webview DDL. So the two tables the late
 * steps touch are created below in their pre-migration shape.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import {
  MIGRATIONS,
  assertMigrationOrder,
  createMigrationContext,
  runMigrations,
  type Migration,
} from '../src/migrations'
import type { RawSqliteHandle } from '../src/index'

/** The ids that were registered late, below ids that had already shipped. */
const LATE_LOWER_IDS = [118, 119, 124] as const

const isLate = (id: number) => (LATE_LOWER_IDS as readonly number[]).includes(id)

const open = () => new Database(':memory:') as unknown as RawSqliteHandle

const columns = (raw: RawSqliteHandle, table: string) =>
  (raw.pragma(`table_info(${table})`) as { name: string }[]).map((c) => c.name)

const recordedIds = (raw: RawSqliteHandle) =>
  (raw.prepare('SELECT id FROM schema_migrations').all() as { id: number }[]).map((r) => r.id)

const tableExists = (raw: RawSqliteHandle, table: string) =>
  raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?").get(table)

/**
 * `quotes`, `focus_sessions` and `courses` as an earlier build left them: every column from
 * schema.ts except the ones the late steps and the L9 enrolment step add. `courses` is here
 * because 157 alters it (enrolment mode, published and archived times), so a database that
 * predates that step already has the table and only lacks the columns.
 */
const createPreMigrationTables = (raw: RawSqliteHandle) =>
  raw.exec(`
    CREATE TABLE quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      author TEXT NOT NULL,
      context TEXT,
      tags TEXT NOT NULL DEFAULT '[]',
      is_user_added INTEGER NOT NULL DEFAULT 0,
      favorite INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE focus_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      planned_minutes INTEGER NOT NULL,
      actual_minutes REAL,
      type TEXT NOT NULL DEFAULT 'pomodoro',
      task TEXT,
      leaks INTEGER NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      mood INTEGER,
      notes TEXT,
      mode TEXT NOT NULL DEFAULT 'standard',
      locked_until TEXT,
      allowlist_id INTEGER,
      allow_snapshot TEXT,
      exit_requested_at TEXT,
      ended_early INTEGER NOT NULL DEFAULT 0,
      state TEXT,
      tier TEXT,
      exit_reason TEXT,
      hard_cap_at TEXT
    );
    CREATE TABLE courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      track_id TEXT NOT NULL,
      title TEXT NOT NULL,
      "order" INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `)

describe('late-registered migrations below already-shipped ids', () => {
  it('applies 118, 119 and 124 to a database that recorded everything else, and re-runs nothing', () => {
    // The registry itself: ordered, unique, and these three really are in it.
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids).toEqual([...ids].sort((a, b) => a - b))
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of LATE_LOWER_IDS) expect(ids).toContain(id)

    const highestLate = Math.max(...LATE_LOWER_IDS)
    // Ids above the late three: 130 and 131 once main is merged in, none on the
    // PR branch alone. Either way they must already be recorded, not re-run.
    const higherIds = ids.filter((id) => id > highestLate)

    // A database from before the three were registered: run the registry
    // without them, exactly as that build would have.
    const raw = open()
    createPreMigrationTables(raw)
    const earlier = MIGRATIONS.filter((m) => !isLate(m.id)) as Migration[]
    const firstRun = runMigrations(raw, earlier)
    expect(firstRun.applied.map((m) => m.id)).toEqual(earlier.map((m) => m.id))
    expect(recordedIds(raw).sort((a, b) => a - b)).toEqual(earlier.map((m) => m.id))
    for (const id of LATE_LOWER_IDS) expect(recordedIds(raw)).not.toContain(id)

    // What those three steps add is missing from this database.
    expect(columns(raw, 'quotes')).not.toContain('language')
    expect(columns(raw, 'quotes')).not.toContain('hidden')
    expect(columns(raw, 'focus_sessions')).not.toContain('exit_pin_failures')
    expect(tableExists(raw, 'agenda_skips')).toBeUndefined()

    // The next open with the current registry applies exactly the three.
    const secondRun = runMigrations(raw, MIGRATIONS)
    expect(secondRun.applied.map((m) => m.id)).toEqual([...LATE_LOWER_IDS])
    expect(secondRun.version).toBe(Math.max(...ids))
    expect(recordedIds(raw).sort((a, b) => a - b)).toEqual(ids)
    for (const id of higherIds) expect(secondRun.applied.map((m) => m.id)).not.toContain(id)

    // And the steps did what they claim on this database.
    expect(columns(raw, 'quotes')).toEqual(expect.arrayContaining(['language', 'hidden']))
    expect(columns(raw, 'focus_sessions')).toEqual(
      expect.arrayContaining(['exit_pin_failures', 'exit_pin_window_start']),
    )
    expect(tableExists(raw, 'agenda_skips')).toEqual({ name: 'agenda_skips' })

    // Existing quote rows became visible English, the default the migration promises.
    raw.exec(
      "INSERT INTO quotes (text, author, created_at) VALUES ('a quote', 'someone', '2026-01-01T00:00:00Z');",
    )
    expect(raw.prepare('SELECT language, hidden FROM quotes').get()).toEqual({
      language: 'en',
      hidden: 0,
    })

    // A third open is a no-op: nothing is applied twice.
    expect(runMigrations(raw, MIGRATIONS).applied).toEqual([])
  })

  it('leaves a database that already has the columns alone', () => {
    const raw = open()
    createPreMigrationTables(raw)
    const ctx = createMigrationContext(raw)

    // Fresh databases get these columns from schema.ts, so the steps must find
    // them present: addColumn returns false and nothing is created twice.
    ctx.addColumn('quotes', 'language', "TEXT NOT NULL DEFAULT 'en'")
    ctx.addColumn('quotes', 'hidden', 'INTEGER NOT NULL DEFAULT 0')
    ctx.addColumn('focus_sessions', 'exit_pin_failures', 'INTEGER NOT NULL DEFAULT 0')
    ctx.addColumn('focus_sessions', 'exit_pin_window_start', 'TEXT')

    for (const m of MIGRATIONS.filter((m) => isLate(m.id))) {
      expect(() => m.up(ctx)).not.toThrow()
    }
    expect(ctx.hasTable('agenda_skips')).toBe(true)
    expect(() => MIGRATIONS.filter((m) => isLate(m.id)).forEach((m) => m.up(ctx))).not.toThrow()
    expect(columns(raw, 'quotes')).toEqual(expect.arrayContaining(['language', 'hidden']))
    expect(columns(raw, 'focus_sessions')).toEqual(
      expect.arrayContaining(['exit_pin_failures', 'exit_pin_window_start']),
    )
  })
})
