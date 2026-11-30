/** Migration 076: the review target column (spec 06/DSG-40302). */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { reviewTargetMigration } from '../src/migrations/076-review-target'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

describe('migration 076', () => {
  it('is registered in order, adds the column once and defaults old rows to 20', () => {
    assertMigrationOrder(MIGRATIONS)
    expect(MIGRATIONS.some((m) => m.id === 76)).toBe(true)
    const raw = new Database(':memory:')
    raw.exec('CREATE TABLE user_settings (id INTEGER PRIMARY KEY)')
    raw.exec('INSERT INTO user_settings (id) VALUES (1)')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    reviewTargetMigration.up(ctx)
    reviewTargetMigration.up(ctx)
    expect(ctx.hasColumn('user_settings', 'review_target')).toBe(true)
    const row = raw.prepare('SELECT review_target AS t FROM user_settings WHERE id = 1').get() as {
      t: number
    }
    expect(row.t).toBe(20)
  })
})
