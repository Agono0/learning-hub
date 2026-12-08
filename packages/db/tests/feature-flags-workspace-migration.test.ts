/**
 * Migration 761: the feature-flag store's workspace dimension (#6956).
 *
 * The table was install-wide, so the rebuild has to answer for every row it copies: one workspace
 * stamps its id, no workspace stamps `'local'` (the id a single-device install reads), and several
 * workspaces with rows refuse rather than stamp a bucket no read asks for. The key becomes
 * `(workspace_id, name)`, which is the point of the rebuild, and the shape is asserted because a
 * rebuild is where an index or a default disappears quietly.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import {
  INSTALL_FLAG_WORKSPACE,
  featureFlagsWorkspaceMigration,
} from '../src/migrations/761-feature-flags-workspace'
import { runMigrations } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

/** The table as 535 built it: the flag name alone is the key. */
const OLD_TABLE = `CREATE TABLE "feature_flags" (
  name TEXT PRIMARY KEY NOT NULL,
  gates TEXT NOT NULL DEFAULT '',
  owner_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  surfaces TEXT NOT NULL DEFAULT '',
  rollout_percent INTEGER NOT NULL DEFAULT 0
)`

const SEED = [
  ['alpha', 'the alpha gate', 'owner-1', '2026-12-03T00:00:00.000Z', '/alpha', 0],
  ['beta', 'the beta gate', 'owner-2', '2026-12-03T00:00:00.000Z', '', 40],
  ['gamma', 'the gamma gate', 'owner-3', '2026-12-04T00:00:00.000Z', '/gamma,/api/gamma', 100],
] as const

function database(options: { workspaces?: string[]; seed?: boolean } = {}) {
  const sqlite = new Database(':memory:')
  sqlite.exec('CREATE TABLE workspaces (id TEXT PRIMARY KEY NOT NULL, name TEXT);')
  for (const id of options.workspaces ?? []) {
    sqlite.exec(`INSERT INTO workspaces (id, name) VALUES ('${id}', '${id}')`)
  }
  sqlite.exec(OLD_TABLE)
  const insert = sqlite.prepare(
    'INSERT INTO feature_flags (name, gates, owner_id, created_at, surfaces, rollout_percent) VALUES (?, ?, ?, ?, ?, ?)',
  )
  if (options.seed !== false) for (const row of SEED) insert.run(...row)
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

const rows = (sqlite: Database.Database) =>
  sqlite
    .prepare(
      'SELECT name, workspace_id, gates, owner_id, created_at, surfaces, rollout_percent FROM feature_flags ORDER BY name',
    )
    .all() as Array<{
    name: string
    workspace_id: string
    gates: string
    owner_id: string
    created_at: string
    surfaces: string
    rollout_percent: number
  }>

describe('migration 761, the feature-flag workspace dimension', () => {
  it('keeps three flags with their values and stamps the install one workspace', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      expect(runMigrations(raw, [featureFlagsWorkspaceMigration]).applied).toEqual([
        { id: 761, name: 'feature-flags-workspace' },
      ])
      const after = rows(sqlite)
      expect(after.map((row) => row.name)).toEqual(['alpha', 'beta', 'gamma'])
      for (const row of after) expect(row.workspace_id).toBe('ws-only')
      expect(after[1]).toMatchObject({
        gates: 'the beta gate',
        owner_id: 'owner-2',
        created_at: '2026-12-03T00:00:00.000Z',
        surfaces: '',
        rollout_percent: 40,
      })
    } finally {
      sqlite.close()
    }
  })

  it('stamps local when the install holds no workspace row at all', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [featureFlagsWorkspaceMigration])
      const after = rows(sqlite)
      expect(after).toHaveLength(3)
      for (const row of after) expect(row.workspace_id).toBe(INSTALL_FLAG_WORKSPACE)
    } finally {
      sqlite.close()
    }
  })

  it('refuses, and names the rows, when several workspaces hold flags', () => {
    // The rows cannot be attributed from anything the table carries, and no read on an install with
    // workspaces asks for 'local': stamping it would move every flag out of every workspace's reach.
    const { sqlite, raw } = database({ workspaces: ['ws-a', 'ws-b'] })
    try {
      expect(() => runMigrations(raw, [featureFlagsWorkspaceMigration])).toThrow(
        /3 feature flag row\(s\) cannot be attributed to a workspace on an install with 2 workspaces/,
      )
      // The refusal happens before any DDL, so the old table and its rows are untouched.
      const columns = sqlite.prepare('PRAGMA table_info("feature_flags")').all() as Array<{
        name: string
      }>
      expect(columns.map((column) => column.name)).not.toContain('workspace_id')
      expect(rows(sqlite)).toHaveLength(0)
      const kept = sqlite.prepare('SELECT COUNT(*) AS n FROM feature_flags').get() as { n: number }
      expect(kept.n).toBe(3)
    } finally {
      sqlite.close()
    }
  })

  it('rebuilds an empty table when several workspaces hold no flags at all', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-a', 'ws-b'], seed: false })
    try {
      runMigrations(raw, [featureFlagsWorkspaceMigration])
      const columns = sqlite.prepare('PRAGMA table_info("feature_flags")').all() as Array<{
        name: string
      }>
      expect(columns.map((column) => column.name)).toContain('workspace_id')
      expect(sqlite.prepare('SELECT COUNT(*) AS n FROM feature_flags').get()).toEqual({ n: 0 })
    } finally {
      sqlite.close()
    }
  })

  it('lets two workspaces hold a flag of the same name, and one workspace hold only one', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      runMigrations(raw, [featureFlagsWorkspaceMigration])
      const insert = sqlite.prepare(
        'INSERT INTO feature_flags (name, workspace_id, gates, owner_id, created_at, surfaces, rollout_percent) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      insert.run(
        'delta',
        'ws-other',
        'the delta gate',
        'owner-4',
        '2026-12-05T00:00:00.000Z',
        '',
        10,
      )
      expect(() =>
        insert.run('delta', 'ws-other', 'again', 'owner-4', '2026-12-05T00:00:00.000Z', '', 20),
      ).toThrow(/UNIQUE|PRIMARY KEY/i)
      const delta = sqlite
        .prepare(
          'SELECT workspace_id, rollout_percent FROM feature_flags WHERE name = ? ORDER BY workspace_id',
        )
        .all('delta') as Array<{ workspace_id: string; rollout_percent: number }>
      expect(delta).toEqual([
        { workspace_id: 'ws-only', rollout_percent: 0 },
        { workspace_id: 'ws-other', rollout_percent: 10 },
      ])
    } finally {
      sqlite.close()
    }
  })

  it('keeps the column defaults and leaves no index beyond the key it rebuilt', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      runMigrations(raw, [featureFlagsWorkspaceMigration])
      const columns = sqlite.prepare('PRAGMA table_info("feature_flags")').all() as Array<{
        name: string
        dflt_value: string | null
        notnull: number
        pk: number
      }>
      const byName = new Map(columns.map((column) => [column.name, column]))
      expect(byName.get('gates')?.dflt_value).toBe("''")
      expect(byName.get('surfaces')?.dflt_value).toBe("''")
      expect(byName.get('rollout_percent')?.dflt_value).toBe('0')
      expect(byName.get('workspace_id')?.notnull).toBe(1)
      // Both key columns carry a position in the primary key, and nothing else does.
      expect(byName.get('workspace_id')?.pk).toBe(1)
      expect(byName.get('name')?.pk).toBe(2)
      expect(columns.filter((column) => column.pk > 0)).toHaveLength(2)
      const indexes = sqlite.prepare('PRAGMA index_list("feature_flags")').all() as Array<{
        origin: string
      }>
      expect(indexes.every((index) => index.origin === 'pk')).toBe(true)
    } finally {
      sqlite.close()
    }
  })

  it('is idempotent: a second run changes nothing and stamps nothing', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      runMigrations(raw, [featureFlagsWorkspaceMigration])
      const report = runMigrations(raw, [featureFlagsWorkspaceMigration])
      expect(report.applied).toEqual([])
      for (const row of rows(sqlite)) expect(row.workspace_id).toBe('ws-only')
    } finally {
      sqlite.close()
    }
  })
})
