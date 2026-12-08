/**
 * Migration 785: the reader's settings belong to a workspace (#7771).
 *
 * The table was one row for the install, keyed on the literal `'default'`, so a second seat's font
 * choice changed the first seat's screen. The key becomes the workspace id; the existing row moves to
 * the install's one workspace where there is exactly one, and to `'local'` where there is none or
 * several, because on a multi-seat install nothing on the row says which seat set it.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { readingPrefsPerWorkspaceMigration } from '../src/migrations/785-reading-prefs-per-workspace'
import { runMigrations } from '../src/migrations/runner'
import { initDb, setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import { createWorkspace } from '../src/repos/workspace-admin'
import { getReaderSettings, saveReaderSettings } from '../src/repos/reading-book'

function database(options: { workspaces?: string[] } = {}) {
  const sqlite = new Database(':memory:')
  sqlite.exec(`CREATE TABLE "workspaces" (id TEXT PRIMARY KEY NOT NULL, name TEXT);`)
  sqlite.exec(`CREATE TABLE "reading_prefs" (
    "id" text PRIMARY KEY NOT NULL DEFAULT 'default',
    "settings" text NOT NULL DEFAULT '{}',
    "updated_at" text NOT NULL
  );`)
  sqlite.exec(
    `INSERT INTO "reading_prefs" ("id", "settings", "updated_at") VALUES ('default', '{"sizeLevel":4}', '2026-01-01T00:00:00.000Z');`,
  )
  for (const id of options.workspaces ?? []) {
    sqlite.exec(`INSERT INTO "workspaces" (id, name) VALUES ('${id}', '${id}');`)
  }
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

const rows = (sqlite: Database.Database) =>
  sqlite.prepare('SELECT workspace_id, settings FROM "reading_prefs"').all() as {
    workspace_id: string
    settings: string
  }[]

describe('migration 785, the reading settings key', () => {
  it('moves the install row onto its one workspace and keeps the settings', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      expect(runMigrations(raw, [readingPrefsPerWorkspaceMigration]).applied).toEqual([
        { id: 785, name: 'reading-prefs-per-workspace' },
      ])
      expect(rows(sqlite)).toEqual([{ workspace_id: 'ws-only', settings: '{"sizeLevel":4}' }])
    } finally {
      sqlite.close()
    }
  })

  it('leaves the row in the install bucket when there is no workspace, and when there are several', () => {
    for (const workspaces of [[], ['ws-a', 'ws-b']]) {
      const { sqlite, raw } = database({ workspaces })
      try {
        runMigrations(raw, [readingPrefsPerWorkspaceMigration])
        expect(rows(sqlite)).toEqual([{ workspace_id: 'local', settings: '{"sizeLevel":4}' }])
      } finally {
        sqlite.close()
      }
    }
  })

  it('keys the table on the workspace and drops the old literal key', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      runMigrations(raw, [readingPrefsPerWorkspaceMigration])
      const columns = sqlite.prepare('PRAGMA table_info("reading_prefs")').all() as {
        name: string
        pk: number
      }[]
      expect(columns.map((column) => column.name)).toEqual(['workspace_id', 'settings', 'updated_at'])
      expect(columns.find((column) => column.pk === 1)?.name).toBe('workspace_id')
      // A second run has nothing to move, and says so by applying nothing.
      expect(runMigrations(raw, [readingPrefsPerWorkspaceMigration]).applied).toEqual([])
      expect(rows(sqlite)).toHaveLength(1)
    } finally {
      sqlite.close()
    }
  })
})

describe('two workspaces on one install read with their own settings', () => {
  let db: LearningHubDB
  let workspaceA: string
  let workspaceB: string

  beforeAll(async () => {
    db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-reading-prefs-')), 's.db') })
    setDb(db)
    const made = (name: string) =>
      createWorkspace(
        { name, creatorId: 'u1', creatorEmail: 'u1@example.test', creatorLanguage: 'en' },
        { db },
      ).workspaceId
    workspaceA = made('Reading A')
    workspaceB = made('Reading B')
  })

  it('keeps one seat\'s font out of the other seat\'s screen', () => {
    saveReaderSettings(
      { fontId: 'amiri', sizeLevel: 4, lineHeight: 1.9, direction: 'rtl' },
      { db, workspaceId: workspaceA },
    )
    expect(getReaderSettings({ db, workspaceId: workspaceA })).toMatchObject({
      fontId: 'amiri',
      sizeLevel: 4,
      direction: 'rtl',
    })
    // The control: the same call for the other workspace gets the defaults, not A's choice.
    const other = getReaderSettings({ db, workspaceId: workspaceB })
    expect(other.sizeLevel).not.toBe(4)
    expect(other.direction).not.toBe('rtl')
  })
})
