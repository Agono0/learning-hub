/** Migration 077: the calm sky column (spec 07/MKT-39603). */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { calmSkyMigration } from '../src/migrations/077-calm-sky'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

describe('migration 077', () => {
  it('is registered in order, adds the column once and defaults old rows to 0', () => {
    assertMigrationOrder(MIGRATIONS)
    expect(MIGRATIONS.some((m) => m.id === 77)).toBe(true)
    const raw = new Database(':memory:')
    raw.exec('CREATE TABLE user_world_settings (id INTEGER PRIMARY KEY)')
    raw.exec('INSERT INTO user_world_settings (id) VALUES (1)')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    calmSkyMigration.up(ctx)
    calmSkyMigration.up(ctx)
    expect(ctx.hasColumn('user_world_settings', 'calm_sky')).toBe(true)
    const row = raw.prepare('SELECT calm_sky AS t FROM user_world_settings WHERE id = 1').get() as {
      t: number
    }
    expect(row.t).toBe(0)
  })
})
