/**
 * Migration 760: the ambient scene family's workspace dimension (#6955).
 *
 * The column is only half the change; the other half is what it does to rows that already exist. The
 * rule this holds: a row is filled when the install has exactly one workspace (so the answer is
 * knowable), and left NULL when it has none or several (so no scene is attributed to a workspace the
 * migration guessed). NULL keeps the meaning those rows already had - the install's own scenes - which
 * is why the step is safe, and why the column stays nullable until every writer knows its workspace.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import {
  SCENE_TENANCY_TABLES,
  scenesWorkspaceDimensionMigration,
} from '../src/migrations/760-scenes-workspace-dimension'
import { runMigrations } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

/** Each table's own key, so the assertion reads the row the seed wrote. */
const KEY_COLUMN: Record<(typeof SCENE_TENANCY_TABLES)[number], string> = {
  scenes: 'id',
  scene_slots: 'slot',
  scene_prefs: 'scene_id',
}

const tableDdl = (table: string, key: string) =>
  `CREATE TABLE "${table}" ("${key}" TEXT PRIMARY KEY NOT NULL);`

function database(options: { workspaces?: string[] } = {}) {
  const sqlite = new Database(':memory:')
  sqlite.exec(`CREATE TABLE workspaces (id TEXT PRIMARY KEY NOT NULL, name TEXT);`)
  for (const table of SCENE_TENANCY_TABLES) {
    const key = KEY_COLUMN[table]
    sqlite.exec(tableDdl(table, key))
    sqlite.exec(`INSERT INTO "${table}" ("${key}") VALUES ('row-1')`)
  }
  for (const id of options.workspaces ?? []) {
    sqlite.exec(`INSERT INTO workspaces (id, name) VALUES ('${id}', '${id}')`)
  }
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

type SceneTable = (typeof SCENE_TENANCY_TABLES)[number]

const workspaceOf = (sqlite: Database.Database, table: SceneTable) =>
  (
    sqlite
      .prepare(`SELECT workspace_id FROM "${table}" WHERE "${KEY_COLUMN[table]}" = 'row-1'`)
      .get() as { workspace_id: string | null }
  ).workspace_id

describe('migration 760, the ambient scene family expand step', () => {
  it('adds the column to all three tables and fills it when one workspace owns them', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      expect(runMigrations(raw, [scenesWorkspaceDimensionMigration]).applied).toEqual([
        { id: 760, name: 'scenes-workspace-dimension' },
      ])
      for (const table of SCENE_TENANCY_TABLES) expect(workspaceOf(sqlite, table)).toBe('ws-only')
    } finally {
      sqlite.close()
    }
  })

  it('leaves the rows NULL on a single-device install, which has no workspace row', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [scenesWorkspaceDimensionMigration])
      for (const table of SCENE_TENANCY_TABLES) expect(workspaceOf(sqlite, table)).toBeNull()
    } finally {
      sqlite.close()
    }
  })

  it('leaves the rows NULL when several workspaces exist, because no row can be attributed', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-a', 'ws-b'] })
    try {
      runMigrations(raw, [scenesWorkspaceDimensionMigration])
      for (const table of SCENE_TENANCY_TABLES) expect(workspaceOf(sqlite, table)).toBeNull()
    } finally {
      sqlite.close()
    }
  })

  it('keeps the column nullable, so a writer that knows no workspace still writes', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      runMigrations(raw, [scenesWorkspaceDimensionMigration])
      expect(() =>
        sqlite.exec(`INSERT INTO scenes (id, name) VALUES ('row-2', 'written without a workspace')`),
      ).not.toThrow()
    } finally {
      sqlite.close()
    }
  })

  it('is idempotent: a second run adds nothing and changes no row', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      runMigrations(raw, [scenesWorkspaceDimensionMigration])
      sqlite.exec(`UPDATE scenes SET workspace_id = NULL`)
      runMigrations(raw, [scenesWorkspaceDimensionMigration])
      expect(workspaceOf(sqlite, 'scenes')).toBeNull()
    } finally {
      sqlite.close()
    }
  })
})
