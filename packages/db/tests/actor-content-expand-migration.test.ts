/**
 * Migration 766: the expand step for the tables 754 did not cover (#2421, MIG-002).
 *
 * The rule is 754's, and the test holds the same three cases: a row is filled when the install has
 * exactly one workspace, and left NULL when it has none or several, because NULL is the meaning
 * those rows already had. `actor_id` is never filled: nothing on the row says who owns it.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import {
  ACTOR_CONTENT_TABLES,
  ACTOR_SCOPED_TABLES,
  actorContentExpandMigration,
} from '../src/migrations/766-actor-content-expand'
import { runMigrations } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const tableDdl = (table: string) =>
  `CREATE TABLE "${table}" (id INTEGER PRIMARY KEY NOT NULL, title TEXT);`

function database(options: { workspaces?: string[]; skip?: string } = {}) {
  const sqlite = new Database(':memory:')
  sqlite.exec(`CREATE TABLE workspaces (id TEXT PRIMARY KEY NOT NULL, name TEXT);`)
  for (const table of ACTOR_CONTENT_TABLES) {
    if (table === options.skip) continue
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

const columns = (sqlite: Database.Database, table: string) =>
  (sqlite.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[]).map((c) => c.name)

describe('migration 766, the actor and content expand step', () => {
  it('adds workspace_id to all seven and fills it when one workspace owns them', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      expect(runMigrations(raw, [actorContentExpandMigration]).applied).toEqual([
        { id: 766, name: 'actor-content-expand' },
      ])
      for (const table of ACTOR_CONTENT_TABLES) {
        expect(columns(sqlite, table)).toContain('workspace_id')
        expect(workspaceOf(sqlite, table)).toBe('ws-only')
      }
    } finally {
      sqlite.close()
    }
  })

  it('adds actor_id to the two focus tables only, and leaves it NULL', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'] })
    try {
      runMigrations(raw, [actorContentExpandMigration])
      for (const table of ACTOR_SCOPED_TABLES) {
        expect(columns(sqlite, table)).toContain('actor_id')
        const row = sqlite.prepare(`SELECT actor_id FROM "${table}" WHERE id = 1`).get() as {
          actor_id: string | null
        }
        expect(row.actor_id).toBeNull()
      }
      for (const table of ACTOR_CONTENT_TABLES.filter(
        (t) => !(ACTOR_SCOPED_TABLES as readonly string[]).includes(t),
      )) {
        expect(columns(sqlite, table)).not.toContain('actor_id')
      }
    } finally {
      sqlite.close()
    }
  })

  it('leaves the rows NULL on a single-device install, which has no workspace row', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [actorContentExpandMigration])
      for (const table of ACTOR_CONTENT_TABLES) expect(workspaceOf(sqlite, table)).toBeNull()
    } finally {
      sqlite.close()
    }
  })

  it('leaves the rows NULL when several workspaces exist, so no row is attributed by a guess', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-a', 'ws-b'] })
    try {
      runMigrations(raw, [actorContentExpandMigration])
      for (const table of ACTOR_CONTENT_TABLES) expect(workspaceOf(sqlite, table)).toBeNull()
    } finally {
      sqlite.close()
    }
  })

  it('skips a table that is not there rather than failing the install', () => {
    const { sqlite, raw } = database({ workspaces: ['ws-only'], skip: 'palaces' })
    try {
      expect(runMigrations(raw, [actorContentExpandMigration]).applied).toHaveLength(1)
      expect(workspaceOf(sqlite, 'goals')).toBe('ws-only')
    } finally {
      sqlite.close()
    }
  })
})

describe('migration 766, the focus indexes', () => {
  function focusDatabase() {
    const sqlite = new Database(':memory:')
    sqlite.exec(`CREATE TABLE workspaces (id TEXT PRIMARY KEY NOT NULL, name TEXT);`)
    sqlite.exec(
      `CREATE TABLE "focus_allowlists" (id INTEGER PRIMARY KEY NOT NULL, name TEXT NOT NULL);`,
    )
    sqlite.exec(`CREATE UNIQUE INDEX "focus_allowlist_name_idx" ON "focus_allowlists" ("name");`)
    sqlite.exec(
      `CREATE TABLE "focus_blocklist" (id INTEGER PRIMARY KEY NOT NULL, pattern TEXT NOT NULL, scope TEXT NOT NULL);`,
    )
    sqlite.exec(
      `CREATE UNIQUE INDEX "focus_blocklist_pattern_uq" ON "focus_blocklist" ("pattern", "scope");`,
    )
    for (const table of ACTOR_CONTENT_TABLES) {
      if (table === 'focus_allowlists' || table === 'focus_blocklist') continue
      sqlite.exec(tableDdl(table))
    }
    return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
  }

  it('still refuses a second install-level list with the same name, which the old index refused', () => {
    const { sqlite, raw } = focusDatabase()
    try {
      runMigrations(raw, [actorContentExpandMigration])
      const insert = sqlite.prepare(
        `INSERT INTO "focus_allowlists" ("name", "workspace_id") VALUES (?, NULL)`,
      )
      insert.run('Allowed sites')
      expect(() => insert.run('Allowed sites')).toThrow(/UNIQUE/)
    } finally {
      sqlite.close()
    }
  })

  it('lets two workspaces each hold a list with the same name', () => {
    const { sqlite, raw } = focusDatabase()
    try {
      runMigrations(raw, [actorContentExpandMigration])
      const insert = sqlite.prepare(
        `INSERT INTO "focus_allowlists" ("name", "workspace_id") VALUES (?, ?)`,
      )
      insert.run('Allowed sites', 'ws-a')
      insert.run('Allowed sites', 'ws-b')
      expect(() => insert.run('Allowed sites', 'ws-a')).toThrow(/UNIQUE/)
    } finally {
      sqlite.close()
    }
  })

  it('keeps the blocklist constraint the same way, install-level and per workspace', () => {
    const { sqlite, raw } = focusDatabase()
    try {
      runMigrations(raw, [actorContentExpandMigration])
      const install = sqlite.prepare(
        `INSERT INTO "focus_blocklist" ("pattern", "scope", "workspace_id") VALUES (?, ?, NULL)`,
      )
      install.run('blocked.example', 'domain')
      expect(() => install.run('blocked.example', 'domain')).toThrow(/UNIQUE/)
      const scoped = sqlite.prepare(
        `INSERT INTO "focus_blocklist" ("pattern", "scope", "workspace_id") VALUES (?, ?, ?)`,
      )
      scoped.run('blocked.example', 'domain', 'ws-a')
      scoped.run('blocked.example', 'domain', 'ws-b')
      expect(() => scoped.run('blocked.example', 'domain', 'ws-a')).toThrow(/UNIQUE/)
    } finally {
      sqlite.close()
    }
  })
})
