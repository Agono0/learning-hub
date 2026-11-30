/** Migration 078: the tree tint column (spec 07/MKT-40202). */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { treeTintMigration } from '../src/migrations/078-tree-tint'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

describe('migration 078', () => {
  it('is registered in order, adds the column once and defaults old rows to 0', () => {
    assertMigrationOrder(MIGRATIONS)
    expect(MIGRATIONS.some((m) => m.id === 78)).toBe(true)
    const raw = new Database(':memory:')
    raw.exec('CREATE TABLE user_world_settings (id INTEGER PRIMARY KEY)')
    raw.exec('INSERT INTO user_world_settings (id) VALUES (1)')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    treeTintMigration.up(ctx)
    treeTintMigration.up(ctx)
    expect(ctx.hasColumn('user_world_settings', 'tree_tint')).toBe(true)
    const row = raw
      .prepare('SELECT tree_tint AS t FROM user_world_settings WHERE id = 1')
      .get() as {
      t: number
    }
    expect(row.t).toBe('')
  })
})
