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
 * Tables come from the caller here, not from the registry: migrations only bring existing tables up
 * to schema.ts, and a fresh database is created from schema.ts by drizzle-kit push / the webview DDL.
 * So the fixture is the real schema DDL (`schemaTableSql()`, generated from `schema.ts`) with the
 * three late steps' effects removed again - which is what an install from before those three
 * registered actually holds. It used to be a hand-written three-table subset; that rotted every
 * time a later migration read a table the subset did not have, which is how #6684 found it.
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
import { schemaTableSql } from '../src/schema-ddl'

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
 * The current schema with the three late steps undone: the columns 118 adds to `quotes`, the one
 * 124 adds to `focus_sessions`, and the `agenda_skips` table 119 creates. `DROP COLUMN` needs
 * SQLite 3.35+, which the bundled better-sqlite3 has.
 */
const createPreMigrationTables = (raw: RawSqliteHandle) => {
  for (const sql of schemaTableSql()) raw.exec(sql)
  raw.exec(`
    ALTER TABLE quotes DROP COLUMN language;
    ALTER TABLE quotes DROP COLUMN hidden;
    ALTER TABLE focus_sessions DROP COLUMN exit_pin_failures;
    DROP TABLE IF EXISTS agenda_skips;
  `)
}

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
