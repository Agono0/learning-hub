import { describe, expect, it } from 'vitest'
import { planHistoryMigration } from '../src/migrations/553-plan-history'

describe('migration 553 plan history', () => {
  it('has the claimed id and name', () => {
    expect(planHistoryMigration.id).toBe(553)
    expect(planHistoryMigration.name).toBe('plan-history')
  })

  it('creates the table and an index, and does nothing when the table exists', () => {
    const sql: string[] = []
    let exists = false
    const ctx = {
      hasTable: () => exists,
      raw: {
        exec(s: string) {
          sql.push(s)
          exists = true
        },
      },
    }
    planHistoryMigration.up(ctx as never)
    planHistoryMigration.up(ctx as never)
    expect(sql).toHaveLength(2)
    expect(sql[0]).toContain('CREATE TABLE IF NOT EXISTS "plan_history"')
    expect(sql[1]).toContain('CREATE INDEX IF NOT EXISTS')
  })
})
