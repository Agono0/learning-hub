/**
 * Migration 770: the expand step of the curriculum family's tenancy (#7074).
 *
 * The column is only half the change; the other half is what it does to rows that already exist. The
 * rule is 754's, unchanged: a row is filled when the install has exactly one workspace (so the answer
 * is knowable), and left NULL when it has none or several (so no row is attributed to a workspace the
 * migration guessed). NULL keeps the meaning those rows already had, which is why the step is safe.
 *
 * `exam_dates` is deliberately not in the list: it has carried `workspace_id` since the exam scope
 * work (608), and adding it twice would fail.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import {
  CURRICULUM_TENANCY_TABLES,
  curriculumTenancyExpandMigration,
} from '../src/migrations/770-curriculum-tenancy-expand'
import { runMigrations } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const tableDdl = (table: string) =>
  `CREATE TABLE "${table}" (id INTEGER PRIMARY KEY NOT NULL, title TEXT);`

function database(options: { workspaces?: string[] } = {}) {
  const sqlite = new Database(':memory:')
  sqlite.exec(`CREATE TABLE workspaces (id TEXT PRIMARY KEY NOT NULL, name TEXT);`)
  for (const table of CURRICULUM_TENANCY_TABLES) {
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

describe('migration 770, the curriculum family expand step', () => {
  it('adds the column to all twenty-one tables and fills it when one workspace owns them', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      expect(runMigrations(raw, [curriculumTenancyExpandMigration]).applied).toEqual([
        { id: 770, name: 'curriculum-tenancy-expand' },
      ])
      expect(CURRICULUM_TENANCY_TABLES).toHaveLength(21)
      for (const table of CURRICULUM_TENANCY_TABLES)
        expect(workspaceOf(sqlite, table)).toBe('ws-only')
    } finally {
      sqlite.close()
    }
  })

  it('leaves the rows NULL on a single-device install, which has no workspace row', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [curriculumTenancyExpandMigration])
      for (const table of CURRICULUM_TENANCY_TABLES) expect(workspaceOf(sqlite, table)).toBeNull()
    } finally {
      sqlite.close()
    }
  })

  it('leaves the rows NULL when several workspaces exist, because the data cannot say whose they are', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-a', 'ws-b'] })
    try {
      runMigrations(raw, [curriculumTenancyExpandMigration])
      for (const table of CURRICULUM_TENANCY_TABLES) expect(workspaceOf(sqlite, table)).toBeNull()
    } finally {
      sqlite.close()
    }
  })
})
