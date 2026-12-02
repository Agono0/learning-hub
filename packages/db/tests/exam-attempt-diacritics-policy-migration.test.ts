/** Migration 526: the diacritics policy an exam sitting was graded under (ARE-041). */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { examAttemptDiacriticsPolicyMigration } from '../src/migrations/526-exam-attempt-diacritics-policy'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

describe('migration 526', () => {
  it('is registered in order, adds the column once and leaves old rows null', () => {
    assertMigrationOrder(MIGRATIONS)
    expect(MIGRATIONS.some((m) => m.id === 526)).toBe(true)
    const raw = new Database(':memory:')
    raw.exec('CREATE TABLE exam_attempts (id INTEGER PRIMARY KEY, status TEXT)')
    raw.exec("INSERT INTO exam_attempts (id, status) VALUES (1, 'submitted')")
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    examAttemptDiacriticsPolicyMigration.up(ctx)
    examAttemptDiacriticsPolicyMigration.up(ctx)
    expect(ctx.hasColumn('exam_attempts', 'diacritics_policy')).toBe(true)
    const row = raw
      .prepare('SELECT diacritics_policy AS p FROM exam_attempts WHERE id = 1')
      .get() as {
      p: string | null
    }
    expect(row.p).toBeNull()
  })

  it('does nothing on a database that has no exam_attempts table', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    expect(() => examAttemptDiacriticsPolicyMigration.up(ctx)).not.toThrow()
  })
})
