/**
 * Integration of lane L6's two synced tables with the sync layer and the migration list:
 * saved searches and inbox rules merge by a stable natural key, the rules audit log stays on its
 * device, and migrations 229 and 230 are registered in ascending order.
 */
import { describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { SKIP_TABLES, computeRecordNaturalKey } from '../src/sync'

describe('L6 capture tables in sync', () => {
  it('keys a saved search by its lowercased name and a rule by its rule key', () => {
    expect(
      computeRecordNaturalKey('saved_searches', { name_key: 'exam week', name: 'Exam Week' }),
    ).toBe('name:exam week')
    expect(computeRecordNaturalKey('capture_rules', { rule_key: 'rule_ab12' })).toBe(
      'rule:rule_ab12',
    )
  })

  it('syncs both tables and keeps only the per-device rules audit log local', () => {
    expect(SKIP_TABLES.has('saved_searches')).toBe(false)
    expect(SKIP_TABLES.has('capture_rules')).toBe(false)
    expect(SKIP_TABLES.has('capture_rule_log')).toBe(true)
  })

  it('registers migrations 229 and 230, and the whole list stays strictly ascending', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids).toContain(229)
    expect(ids).toContain(230)
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  })
})
