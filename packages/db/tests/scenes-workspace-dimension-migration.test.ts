/**
 * Migration 760: the ambient scene family's workspace dimension (#6955).
 *
 * The column is half the change; the other half is what it does to rows that already exist, and here
 * the owner's rule is stricter than 754's. `scenes.workspace_id` is NOT NULL, a legacy row is stamped
 * with the install's one workspace or with `'local'` when the install has no workspace row at all, and
 * a row that cannot be attributed on a multi-workspace install aborts the migration rather than being
 * attributed to an account it may not belong to.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import {
  INSTALL_WORKSPACE_ID,
  scenesWorkspaceDimensionMigration,
} from '../src/migrations/760-scenes-workspace-dimension'
import { runMigrations } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const SCENES_DDL = `CREATE TABLE "scenes" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "document" TEXT NOT NULL,
  "built_in" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  "deleted_at" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "last_used_at" TEXT
);`

function database(options: { workspaces?: string[]; scenes?: number } = {}) {
  const sqlite = new Database(':memory:')
  sqlite.exec(`CREATE TABLE workspaces (id TEXT PRIMARY KEY NOT NULL, name TEXT);`)
  sqlite.exec(SCENES_DDL)
  sqlite.exec(
    `CREATE TABLE "scene_slots" ("slot" TEXT PRIMARY KEY, "scene_id" TEXT, "updated_at" TEXT NOT NULL);`,
  )
  sqlite.exec(
    `CREATE TABLE "scene_prefs" ("scene_id" TEXT PRIMARY KEY, "hidden" INTEGER NOT NULL DEFAULT 0, "updated_at" TEXT NOT NULL);`,
  )
  sqlite.exec(`INSERT INTO "scene_slots" (slot, updated_at) VALUES ('morning', 'now')`)
  sqlite.exec(`INSERT INTO "scene_prefs" (scene_id, updated_at) VALUES ('s-1', 'now')`)
  const rows = options.scenes ?? 2
  for (let i = 1; i <= rows; i += 1) {
    sqlite.exec(
      `INSERT INTO "scenes" (id, name, document, created_at, updated_at) ` +
        `VALUES ('s-${i}', 'Scene ${i}', '{}', 'now', 'now')`,
    )
  }
  for (const id of options.workspaces ?? []) {
    sqlite.exec(`INSERT INTO workspaces (id, name) VALUES ('${id}', '${id}')`)
  }
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

const sceneWorkspaces = (sqlite: Database.Database) =>
  (
    sqlite.prepare(`SELECT DISTINCT workspace_id AS id FROM "scenes"`).all() as { id: string }[]
  ).map((row) => row.id)

describe('migration 760, the ambient scene family', () => {
  it('stamps every scene with the install one workspace and keeps the table NOT NULL', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      expect(runMigrations(raw, [scenesWorkspaceDimensionMigration]).applied).toEqual([
        { id: 760, name: 'scenes-workspace-dimension' },
      ])
      expect(sceneWorkspaces(sqlite)).toEqual(['ws-only'])
      expect(() =>
        sqlite.exec(
          `INSERT INTO "scenes" (id, name, document, created_at, updated_at) ` +
            `VALUES ('s-9', 'No owner', '{}', 'now', 'now')`,
        ),
      ).toThrow(/NOT NULL/)
      expect(
        (sqlite.prepare(`SELECT workspace_id FROM scene_slots`).get() as { workspace_id: string })
          .workspace_id,
      ).toBe('ws-only')
    } finally {
      sqlite.close()
    }
  })

  it('stamps the install own id when there is no workspace row, and invents none', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [scenesWorkspaceDimensionMigration])
      expect(sceneWorkspaces(sqlite)).toEqual([INSTALL_WORKSPACE_ID])
      expect(
        (sqlite.prepare(`SELECT COUNT(*) AS n FROM workspaces`).get() as { n: number }).n,
      ).toBe(0)
    } finally {
      sqlite.close()
    }
  })

  it('aborts on a multi-workspace install rather than attributing a legacy scene', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-a', 'ws-b'] })
    try {
      expect(() => runMigrations(raw, [scenesWorkspaceDimensionMigration])).toThrow(
        /2 scene row\(s\) cannot be attributed to a workspace on an install with 2 workspaces/,
      )
      const columns = sqlite.prepare(`PRAGMA table_info("scenes")`).all() as { name: string }[]
      expect(columns.map((column) => column.name)).not.toContain('workspace_id')
    } finally {
      sqlite.close()
    }
  })

  it('rebuilds an empty table on a multi-workspace install, because nothing is unattributable', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-a', 'ws-b'], scenes: 0 })
    try {
      runMigrations(raw, [scenesWorkspaceDimensionMigration])
      const columns = sqlite.prepare(`PRAGMA table_info("scenes")`).all() as {
        name: string
        notnull: number
      }[]
      const workspaceId = columns.find((column) => column.name === 'workspace_id')
      expect(workspaceId?.notnull).toBe(1)
    } finally {
      sqlite.close()
    }
  })

  it('keeps both scene indexes through the rebuild', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      runMigrations(raw, [scenesWorkspaceDimensionMigration])
      const indexes = sqlite
        .prepare(`SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'scenes'`)
        .all() as { name: string }[]
      const names = indexes.map((row) => row.name)
      expect(names).toContain('scenes_updated_idx')
      expect(names).toContain('scenes_sort_idx')
    } finally {
      sqlite.close()
    }
  })
})
