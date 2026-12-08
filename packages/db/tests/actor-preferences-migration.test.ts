/**
 * Migration 749: the owner's three per-actor preferences move out of the install-wide
 * `user_settings` row. The copy is only useful if it can say what it copied and prove each value
 * arrived, so this exercises the verification through the real migration transaction: a good copy
 * passes and records its counts, a tampered one blocks and rolls back, and an install with no owner
 * row reports zero compared instead of a pass that looked at nothing.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { actorPreferencesMigration } from '../src/migrations/749-actor-preferences'
import { createMigrationContext, runMigrations, type Migration } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const DDL = `
  CREATE TABLE owner_identity (
    id TEXT PRIMARY KEY NOT NULL,
    singleton INTEGER NOT NULL DEFAULT 1,
    actor_id TEXT NOT NULL,
    owner_mode TEXT NOT NULL,
    pairing_id TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE user_settings (
    id TEXT PRIMARY KEY NOT NULL DEFAULT 'default',
    theme TEXT NOT NULL DEFAULT 'dark',
    haptics_enabled INTEGER NOT NULL DEFAULT true,
    sidebar_collapsed_groups TEXT,
    updated_at TEXT NOT NULL
  );
`

function database(options: { owner?: boolean; settings?: string } = {}) {
  const sqlite = new Database(':memory:')
  sqlite.exec(DDL)
  sqlite.exec(
    `INSERT INTO user_settings (id, theme, haptics_enabled, sidebar_collapsed_groups, updated_at)
     VALUES ('default', 'light', 0, '["deck-a"]', '2026-01-01T00:00:00.000Z')`,
  )
  if (options.settings) sqlite.exec(options.settings)
  if (options.owner !== false) {
    sqlite.exec(
      `INSERT INTO owner_identity (id, actor_id, owner_mode, pairing_id, created_at)
       VALUES ('o1', 'actor-owner', 'owner', 'p1', '2026-01-01T00:00:00.000Z')`,
    )
  }
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

const rows = (sqlite: Database.Database) =>
  sqlite.prepare('SELECT key, value FROM actor_preferences ORDER BY key').all() as {
    key: string
    value: string
  }[]

describe('migration 749 verification', () => {
  it('copies the owner settings and records a passing verification', () => {
    const { sqlite, raw } = database()
    try {
      expect(runMigrations(raw, [actorPreferencesMigration]).applied).toEqual([
        { id: 749, name: 'actor-preferences' },
      ])
      expect(rows(sqlite)).toEqual([
        { key: 'hapticsEnabled', value: 'false' },
        { key: 'sidebarCollapsedGroups', value: '["deck-a"]' },
        { key: 'theme', value: 'light' },
      ])
      expect(
        sqlite.prepare('SELECT compared, mismatched, verdict FROM migration_verifications').get(),
      ).toEqual({ compared: 3, mismatched: 0, verdict: 'pass' })
    } finally {
      sqlite.close()
    }
  })

  it('skips a column that was never set, and counts only what it wrote', () => {
    const { sqlite, raw } = database()
    try {
      sqlite.exec('UPDATE user_settings SET sidebar_collapsed_groups = NULL')
      runMigrations(raw, [actorPreferencesMigration])
      expect(rows(sqlite).map((r) => r.key)).toEqual(['hapticsEnabled', 'theme'])
      expect(
        sqlite.prepare('SELECT compared, mismatched FROM migration_verifications').get(),
      ).toEqual({ compared: 2, mismatched: 0 })
    } finally {
      sqlite.close()
    }
  })

  it('reports zero compared on an install with no owner row', () => {
    const { sqlite, raw } = database({ owner: false })
    try {
      runMigrations(raw, [actorPreferencesMigration])
      expect(rows(sqlite)).toEqual([])
      expect(
        sqlite.prepare('SELECT compared, mismatched, verdict FROM migration_verifications').get(),
      ).toEqual({ compared: 0, mismatched: 0, verdict: 'pass' })
    } finally {
      sqlite.close()
    }
  })

  it('leaves a preference written before the migration alone instead of failing it', () => {
    const { sqlite, raw } = database()
    try {
      sqlite.exec(`CREATE TABLE actor_preferences (
        actor_id TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, updated_at INTEGER NOT NULL,
        PRIMARY KEY (actor_id, key))`)
      sqlite.exec(`INSERT INTO actor_preferences VALUES ('actor-owner', 'theme', 'system', 1)`)
      runMigrations(raw, [actorPreferencesMigration])
      expect(rows(sqlite)).toEqual([
        { key: 'hapticsEnabled', value: 'false' },
        { key: 'sidebarCollapsedGroups', value: '["deck-a"]' },
        { key: 'theme', value: 'system' },
      ])
      // Three expected rows, one of them already existed, so two are this copy's to answer for.
      expect(
        sqlite.prepare('SELECT compared, mismatched FROM migration_verifications').get(),
      ).toEqual({ compared: 2, mismatched: 0 })
    } finally {
      sqlite.close()
    }
  })

  it('blocks a copy that wrote the wrong value and rolls the migration back', () => {
    const { sqlite, raw } = database()
    const broken: Migration = {
      ...actorPreferencesMigration,
      up(ctx) {
        actorPreferencesMigration.up(ctx)
        ctx.raw.exec(`UPDATE actor_preferences SET value = 'dark' WHERE key = 'theme'`)
      },
    }
    try {
      expect(() => runMigrations(raw, [broken])).toThrow(/actor-preferences/)
      // The rollback takes the new table with it, so nothing half-copied survives.
      expect(
        sqlite
          .prepare(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'actor_preferences'",
          )
          .get(),
      ).toBeUndefined()
      expect(sqlite.prepare('SELECT * FROM schema_migrations WHERE id = 749').all()).toEqual([])
      expect(
        sqlite.prepare('SELECT compared, mismatched, verdict FROM migration_verifications').get(),
      ).toEqual({ compared: 3, mismatched: 1, verdict: 'blocked' })
      // The retry, with the copy intact, applies cleanly.
      runMigrations(raw, [actorPreferencesMigration])
      expect(sqlite.prepare('SELECT count(*) AS n FROM actor_preferences').get()).toEqual({ n: 3 })
    } finally {
      sqlite.close()
    }
  })

  it('blocks a copy that silently wrote nothing', () => {
    const { sqlite, raw } = database()
    const broken: Migration = {
      ...actorPreferencesMigration,
      up(ctx) {
        actorPreferencesMigration.up(ctx)
        ctx.raw.exec('DELETE FROM actor_preferences')
      },
    }
    try {
      expect(() => runMigrations(raw, [broken])).toThrow(/actor-preferences/)
      expect(
        sqlite.prepare('SELECT compared, mismatched, verdict FROM migration_verifications').get(),
      ).toEqual({ compared: 3, mismatched: 3, verdict: 'blocked' })
    } finally {
      sqlite.close()
    }
  })

  it('refuses a verification with no pre-copy capture', () => {
    const { sqlite } = database()
    try {
      const ctx = createMigrationContext(sqlite as unknown as RawSqliteHandle)
      expect(() => actorPreferencesMigration.verify!(ctx)).toThrow('missing pre-copy capture')
      actorPreferencesMigration.up(ctx)
      actorPreferencesMigration.verify!(ctx)
      expect(() => actorPreferencesMigration.verify!(ctx)).toThrow('missing pre-copy capture')
    } finally {
      sqlite.close()
    }
  })
})
