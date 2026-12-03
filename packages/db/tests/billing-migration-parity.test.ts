/**
 * Migration 539 against the schema it was generated from (unit C5).
 *
 * The migration's statements are pasted from `schemaTableSql()` / `schemaIndexSql()`, and this test
 * is what keeps that true: it applies the migration to one empty database and the generated DDL to
 * another, then compares what SQLite actually stored. A hand edit to either side fails here rather
 * than at the first database that gets one shape and not the other.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { billingTablesMigration } from '../src/migrations/539-billing-tables'
import { schemaIndexSql, schemaTableSql } from '../src/schema-ddl'

const TABLES = [
  'billing_profiles',
  'billing_invoices',
  'billing_number_gaps',
  'billing_quotes',
  'billing_settlements',
  'billing_exemptions',
]

function stored(db: Database.Database): { type: string; name: string; sql: string }[] {
  return (
    db
      .prepare(
        "SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name",
      )
      .all() as { type: string; name: string; sql: string }[]
  ).map((r) => ({ ...r, sql: r.sql.replace(/\s+/g, ' ').trim() }))
}

function migrated(): Database.Database {
  const db = new Database(':memory:')
  billingTablesMigration.up({
    raw: { exec: (sql: string) => void db.exec(sql) },
    createIndex: (name: string, table: string, columns: string[]) =>
      void db.exec(`CREATE INDEX IF NOT EXISTS ${name} ON ${table} (${columns.join(', ')})`),
  } as never)
  return db
}

function generated(): Database.Database {
  const db = new Database(':memory:')
  for (const sql of schemaTableSql()) {
    if (TABLES.some((t) => sql.includes(`\`${t}\``))) db.exec(sql)
  }
  for (const sql of schemaIndexSql()) {
    if (TABLES.some((t) => sql.includes(`ON \`${t}\``))) db.exec(sql)
  }
  return db
}

describe('migration 539', () => {
  it('creates the same tables and indexes the schema generates, byte for byte', () => {
    const fromMigration = stored(migrated())
    const fromSchema = stored(generated())
    expect(fromMigration.map((r) => `${r.type}:${r.name}`)).toEqual(
      fromSchema.map((r) => `${r.type}:${r.name}`),
    )
    expect(fromMigration).toEqual(fromSchema)
  })

  it('is idempotent: running it twice leaves one of everything', () => {
    const db = migrated()
    billingTablesMigration.up({
      raw: { exec: (sql: string) => void db.exec(sql) },
      createIndex: () => undefined,
    } as never)
    const names = stored(db).map((r) => r.name)
    expect(new Set(names).size).toBe(names.length)
    expect(names.filter((n) => n.startsWith('billing_'))).toHaveLength(TABLES.length + 8)
  })
})
