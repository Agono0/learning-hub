/**
 * Migration 771: a built-in scene is one row per workspace (#7052).
 *
 * 760 made `workspace_id` required but left the key on `id` alone, so the first workspace to seed a
 * built-in owned it and every workspace saw it, and the slot and hidden tables keyed on the slot and
 * the scene id alone, so binding or hiding in one workspace moved it in every workspace. The ruling
 * on the shape was that the id stays the same string in every workspace, so the keys become
 * `(workspace_id, id)`, `(workspace_id, slot)` and `(workspace_id, scene_id)` and the id columns are
 * untouched.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { sceneBuiltinsPerWorkspaceMigration } from '../src/migrations/771-scene-builtins-per-workspace'
import { runMigrations, type MigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

/** The three tables as 760 left them: scene id, slot and scene id are each the whole key. */
const OLD_SCENES = `CREATE TABLE "scenes" (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  document TEXT NOT NULL,
  built_in INTEGER NOT NULL DEFAULT false,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  workspace_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  last_used_at TEXT
)`

const OLD_SLOTS = `CREATE TABLE "scene_slots" (
  slot TEXT PRIMARY KEY NOT NULL,
  workspace_id TEXT,
  scene_id TEXT,
  start_minute INTEGER NOT NULL DEFAULT 360,
  updated_at TEXT NOT NULL
)`

const OLD_PREFS = `CREATE TABLE "scene_prefs" (
  scene_id TEXT PRIMARY KEY NOT NULL,
  workspace_id TEXT,
  hidden INTEGER NOT NULL DEFAULT false,
  updated_at TEXT NOT NULL
)`

function database(options: { workspaces?: string[] } = {}) {
  const sqlite = new Database(':memory:')
  sqlite.exec('CREATE TABLE workspaces (id TEXT PRIMARY KEY NOT NULL, name TEXT);')
  for (const id of options.workspaces ?? []) {
    sqlite.exec(`INSERT INTO workspaces (id, name) VALUES ('${id}', '${id}')`)
  }
  sqlite.exec(OLD_SCENES)
  sqlite.exec(OLD_SLOTS)
  sqlite.exec(OLD_PREFS)
  const scene = sqlite.prepare(
    'INSERT INTO scenes (id, name, document, built_in, created_at, updated_at, deleted_at, workspace_id, sort_order, last_used_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  )
  // One shipped scene, seeded by ws-a, and one scene of the person's own in ws-a.
  scene.run(
    'builtin-dawn',
    'Dawn',
    '{}',
    1,
    '2026-12-01T00:00:00.000Z',
    '2026-12-01T00:00:00.000Z',
    null,
    'ws-a',
    0,
    null,
  )
  scene.run(
    'mine',
    'Mine',
    '{}',
    0,
    '2026-12-01T00:00:00.000Z',
    '2026-12-01T00:00:00.000Z',
    null,
    'ws-a',
    0,
    null,
  )
  sqlite
    .prepare(
      'INSERT INTO scene_slots (slot, workspace_id, scene_id, start_minute, updated_at) VALUES (?, ?, ?, ?, ?)',
    )
    .run('morning', null, 'mine', 360, '2026-12-01T00:00:00.000Z')
  sqlite
    .prepare(
      'INSERT INTO scene_prefs (scene_id, workspace_id, hidden, updated_at) VALUES (?, ?, ?, ?)',
    )
    .run('builtin-dawn', null, 1, '2026-12-01T00:00:00.000Z')
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

const keyColumns = (sqlite: Database.Database, table: string) =>
  (sqlite.prepare(`PRAGMA table_info("${table}")`).all() as { name: string; pk: number }[])
    .filter((column) => Number(column.pk) > 0)
    .sort((a, b) => Number(a.pk) - Number(b.pk))
    .map((column) => column.name)

const indexes = (sqlite: Database.Database, table: string) =>
  (sqlite.prepare(`PRAGMA index_list("${table}")`).all() as { name: string; origin: string }[])
    .filter((index) => index.origin === 'c')
    .map((index) => index.name)
    .sort()

describe('migration 771, per-workspace built-in scenes', () => {
  it('copies a shipped scene into every other workspace and leaves a person own scene where it is', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-a', 'ws-b'] })
    try {
      expect(runMigrations(raw, [sceneBuiltinsPerWorkspaceMigration]).applied).toEqual([
        { id: 771, name: 'scene-builtins-per-workspace' },
      ])
      const rows = sqlite
        .prepare('SELECT id, workspace_id, built_in FROM scenes ORDER BY id, workspace_id')
        .all() as { id: string; workspace_id: string; built_in: number }[]
      expect(rows).toEqual([
        { id: 'builtin-dawn', workspace_id: 'ws-a', built_in: 1 },
        { id: 'builtin-dawn', workspace_id: 'ws-b', built_in: 1 },
        { id: 'mine', workspace_id: 'ws-a', built_in: 0 },
      ])
    } finally {
      sqlite.close()
    }
  })

  it('keys scenes on (workspace_id, id) so the same id is one row per workspace', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-a', 'ws-b'] })
    try {
      runMigrations(raw, [sceneBuiltinsPerWorkspaceMigration])
      expect(keyColumns(sqlite, 'scenes')).toEqual(['workspace_id', 'id'])
      const insert = sqlite.prepare(
        'INSERT INTO scenes (id, name, document, built_in, created_at, updated_at, deleted_at, workspace_id, sort_order, last_used_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      insert.run(
        'shared',
        'Shared',
        '{}',
        0,
        '2026-12-02T00:00:00.000Z',
        '2026-12-02T00:00:00.000Z',
        null,
        'ws-c',
        0,
        null,
      )
      insert.run(
        'shared',
        'Shared',
        '{}',
        0,
        '2026-12-02T00:00:00.000Z',
        '2026-12-02T00:00:00.000Z',
        null,
        'ws-d',
        0,
        null,
      )
      expect(() =>
        insert.run(
          'shared',
          'Shared',
          '{}',
          0,
          '2026-12-02T00:00:00.000Z',
          '2026-12-02T00:00:00.000Z',
          null,
          'ws-c',
          0,
          null,
        ),
      ).toThrow(/UNIQUE|PRIMARY KEY/i)
    } finally {
      sqlite.close()
    }
  })

  it('stamps a slot and a hidden flag that predate the required column, and keys them per workspace', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      runMigrations(raw, [sceneBuiltinsPerWorkspaceMigration])
      expect(keyColumns(sqlite, 'scene_slots')).toEqual(['workspace_id', 'slot'])
      expect(keyColumns(sqlite, 'scene_prefs')).toEqual(['workspace_id', 'scene_id'])
      const slot = sqlite
        .prepare('SELECT workspace_id, scene_id FROM scene_slots WHERE slot = ?')
        .get('morning') as { workspace_id: string; scene_id: string } | undefined
      expect(slot).toEqual({ workspace_id: 'ws-only', scene_id: 'mine' })
      const pref = sqlite
        .prepare('SELECT workspace_id, hidden FROM scene_prefs WHERE scene_id = ?')
        .get('builtin-dawn') as { workspace_id: string; hidden: number } | undefined
      expect(pref).toEqual({ workspace_id: 'ws-only', hidden: 1 })
      // The same slot in another workspace is a different row, which is the point of the key.
      sqlite
        .prepare(
          'INSERT INTO scene_slots (slot, workspace_id, scene_id, start_minute, updated_at) VALUES (?, ?, ?, ?, ?)',
        )
        .run('morning', 'ws-other', 'builtin-dawn', 360, '2026-12-02T00:00:00.000Z')
      const slots = sqlite
        .prepare(
          'SELECT workspace_id, scene_id FROM scene_slots WHERE slot = ? ORDER BY workspace_id',
        )
        .all('morning')
      expect(slots).toEqual([
        { workspace_id: 'ws-only', scene_id: 'mine' },
        { workspace_id: 'ws-other', scene_id: 'builtin-dawn' },
      ])
    } finally {
      sqlite.close()
    }
  })

  it('stamps local when the install holds no workspace row', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [sceneBuiltinsPerWorkspaceMigration])
      const slot = sqlite
        .prepare('SELECT workspace_id FROM scene_slots WHERE slot = ?')
        .get('morning') as {
        workspace_id: string
      }
      expect(slot.workspace_id).toBe('local')
      // No workspace row means nowhere to copy a built-in into, so the shipped scene stays one row.
      const scenes = sqlite.prepare('SELECT COUNT(*) AS n FROM scenes').get() as { n: number }
      expect(scenes.n).toBe(2)
    } finally {
      sqlite.close()
    }
  })

  it('recreates the four indexes the rebuilds drop', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-a'] })
    try {
      runMigrations(raw, [sceneBuiltinsPerWorkspaceMigration])
      expect(indexes(sqlite, 'scenes')).toEqual(['scenes_sort_idx', 'scenes_updated_idx'])
      expect(indexes(sqlite, 'scene_slots')).toEqual(['scene_slots_scene_idx'])
      expect(indexes(sqlite, 'scene_prefs')).toEqual(['scene_prefs_hidden_idx'])
    } finally {
      sqlite.close()
    }
  })

  it('fails when a row the copy should have carried is gone', () => {
    // The point of counting rather than testing `workspace_id IS NULL`: after the rebuild that
    // column is required, so a NULL check is zero by construction and a lost row would pass it.
    const { sqlite } = database({ workspaces: ['ws-a', 'ws-b'] })
    try {
      const ctx = {
        raw: sqlite as unknown as RawSqliteHandle,
        hasTable: (table: string) =>
          sqlite
            .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
            .get(table) !== undefined,
        hasColumn: () => true,
        addColumn: () => false,
        createIndex: (name: string, table: string, columns: string[]) =>
          sqlite.exec(`CREATE INDEX IF NOT EXISTS "${name}" ON "${table}" (${columns.join(', ')})`),
      } as unknown as MigrationContext
      sceneBuiltinsPerWorkspaceMigration.up(ctx)
      sqlite.prepare('DELETE FROM scene_slots WHERE slot = ?').run('morning')
      const run = sceneBuiltinsPerWorkspaceMigration.verify!(ctx)
      expect(run.result.mismatched).toBeGreaterThan(0)
      expect(run.result.blocksContractStep).toBe(true)
      expect(run.result.sampleIds.join(' ')).toMatch(/scene_slots/)
    } finally {
      sqlite.close()
    }
  })

  it('passes its own check when the copy carried every row', () => {
    const { sqlite } = database({ workspaces: ['ws-a', 'ws-b'] })
    try {
      const ctx = {
        raw: sqlite as unknown as RawSqliteHandle,
        hasTable: (table: string) =>
          sqlite
            .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
            .get(table) !== undefined,
        hasColumn: () => true,
        addColumn: () => false,
        createIndex: (name: string, table: string, columns: string[]) =>
          sqlite.exec(`CREATE INDEX IF NOT EXISTS "${name}" ON "${table}" (${columns.join(', ')})`),
      } as unknown as MigrationContext
      sceneBuiltinsPerWorkspaceMigration.up(ctx)
      const run = sceneBuiltinsPerWorkspaceMigration.verify!(ctx)
      expect(run.result.mismatched).toBe(0)
      expect(run.result.blocksContractStep).toBe(false)
      // Two scenes of ws-a plus the built-in copied into ws-b, one slot, one hidden flag.
      expect(run.result.compared).toBe(5)
    } finally {
      sqlite.close()
    }
  })

  it('is idempotent: a second run applies nothing and copies nothing again', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-a', 'ws-b'] })
    try {
      runMigrations(raw, [sceneBuiltinsPerWorkspaceMigration])
      const before = sqlite.prepare('SELECT COUNT(*) AS n FROM scenes').get() as { n: number }
      expect(runMigrations(raw, [sceneBuiltinsPerWorkspaceMigration]).applied).toEqual([])
      const after = sqlite.prepare('SELECT COUNT(*) AS n FROM scenes').get() as { n: number }
      expect(after.n).toBe(before.n)
    } finally {
      sqlite.close()
    }
  })
})
