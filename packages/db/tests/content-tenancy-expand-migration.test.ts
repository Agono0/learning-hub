/**
 * Migration 754: the expand step of the content family's tenancy (#2421, MIG-002).
 *
 * The column is only half the change; the other half is what it does to rows that already exist. The
 * rule this holds: a row is filled when the install has exactly one workspace (so the answer is
 * knowable), and left NULL when it has none or several (so no row is attributed to a workspace the
 * migration guessed). NULL keeps the meaning those rows already had, which is why the step is safe.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import {
  CONTENT_TENANCY_TABLES,
  contentTenancyExpandMigration,
} from '../src/migrations/754-content-tenancy-expand'
import { runMigrations } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const tableDdl = (table: string) =>
  `CREATE TABLE "${table}" (id INTEGER PRIMARY KEY NOT NULL, title TEXT);`

function database(options: { workspaces?: string[] } = {}) {
  const sqlite = new Database(':memory:')
  sqlite.exec(`CREATE TABLE workspaces (id TEXT PRIMARY KEY NOT NULL, name TEXT);`)
  for (const table of CONTENT_TENANCY_TABLES) {
    sqlite.exec(tableDdl(table))
    sqlite.exec(`INSERT INTO "${table}" (id, title) VALUES (1, 'row')`)
  }
  for (const id of options.workspaces ?? []) {
    sqlite.exec(`INSERT INTO workspaces (id, name) VALUES ('${id}', '${id}')`)
  }
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

const workspaceOf = (sqlite: Database.Database, table: string) =>
  (
    sqlite.prepare(`SELECT workspace_id FROM "${table}" WHERE id = 1`).get() as {
      workspace_id: string | null
    }
  ).workspace_id

describe('migration 754, the content family expand step', () => {
  it('adds the column to all thirteen tables and fills it when one workspace owns them', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      expect(runMigrations(raw, [contentTenancyExpandMigration]).applied).toEqual([
        { id: 754, name: 'content-tenancy-expand' },
      ])
      for (const table of CONTENT_TENANCY_TABLES) expect(workspaceOf(sqlite, table)).toBe('ws-only')
    } finally {
      sqlite.close()
    }
  })

  it('leaves the rows NULL on a single-device install, which has no workspace row', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [contentTenancyExpandMigration])
      for (const table of CONTENT_TENANCY_TABLES) expect(workspaceOf(sqlite, table)).toBeNull()
    } finally {
      sqlite.close()
    }
  })

  it('leaves the rows NULL when several workspaces exist, because no row can be attributed', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-a', 'ws-b'] })
    try {
      runMigrations(raw, [contentTenancyExpandMigration])
      for (const table of CONTENT_TENANCY_TABLES) expect(workspaceOf(sqlite, table)).toBeNull()
    } finally {
      sqlite.close()
    }
  })

  it('keeps the column nullable, so a writer that knows no workspace still writes', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      runMigrations(raw, [contentTenancyExpandMigration])
      expect(() =>
        sqlite.exec(`INSERT INTO notes (id, title) VALUES (2, 'written without a workspace')`),
      ).not.toThrow()
    } finally {
      sqlite.close()
    }
  })
})
