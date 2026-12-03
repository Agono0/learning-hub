/**
 * Migration 539 (billing tables): the registry entry, and what running it does to an empty database.
 *
 * The entry is the part that went missing: the migration file sat in `src/migrations/` with nothing in
 * `index.ts` importing it, so `runMigrations` never walked it and the ledger never recorded it. A test
 * that only checked the file exists would have passed through that. These two check the registry and
 * then run the runner, so an unregistered migration fails here instead of shipping quietly.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { MIGRATIONS, assertMigrationOrder, runMigrations } from '../src/migrations'
import { billingTablesMigration } from '../src/migrations/539-billing-tables'
import type { RawSqliteHandle } from '../src/index'

const TABLES = [
  'billing_exemptions',
  'billing_invoices',
  'billing_number_gaps',
  'billing_profiles',
  'billing_quotes',
  'billing_settlements',
]

const INDEXES = [
  'billing_exemptions_ws_idx',
  'billing_invoices_number_uq',
  'billing_invoices_ws_idx',
  'billing_number_gaps_uq',
  'billing_quotes_number_uq',
  'billing_quotes_ws_idx',
  'billing_settlements_invoice_idx',
  'billing_settlements_ws_idx',
]

const open = () => new Database(':memory:') as unknown as RawSqliteHandle

const names = (raw: RawSqliteHandle, type: 'table' | 'index', prefix: string) =>
  (
    raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = ? AND name LIKE ? ORDER BY name`)
      .all(type, `${prefix}%`) as { name: string }[]
  ).map((r) => r.name)

describe('539 billing tables', () => {
  it('is in the registry, once, at its number', () => {
    const found = MIGRATIONS.filter((m) => m.id === 539)
    expect(found).toHaveLength(1)
    expect(found[0]!.name).toBe('billing-tables')
    // The same migration is carried by feat/unit-t2; a merge that keeps both copies fails here
    // rather than at runtime, because two entries with one name are rejected by the order check.
    expect(MIGRATIONS.filter((m) => m.name === 'billing-tables')).toHaveLength(1)
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  })

  it('creates the six tables and their indexes on an empty database, and records itself', () => {
    const raw = open()
    const report = runMigrations(raw, [billingTablesMigration])

    expect(report.applied.map((m) => m.id)).toEqual([539])
    expect(names(raw, 'table', 'billing_')).toEqual(TABLES)
    expect(names(raw, 'index', 'billing_')).toEqual(INDEXES)

    const ledger = raw
      .prepare('SELECT id, name FROM schema_migrations WHERE id = 539')
      .get() as { id: number; name: string } | undefined
    expect(ledger).toEqual({ id: 539, name: 'billing-tables' })
  })

  it('applies once: a second run reports nothing applied and keeps the tables', () => {
    const raw = open()
    runMigrations(raw, [billingTablesMigration])
    const second = runMigrations(raw, [billingTablesMigration])

    expect(second.applied).toEqual([])
    expect(names(raw, 'table', 'billing_')).toEqual(TABLES)
  })
})
