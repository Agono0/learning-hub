/**
 * The planner day store (migration for spec 08.05, AMB-501/504/506).
 *
 * Three small documents read and written whole. The rule: the value is stored exactly as given, so
 * the client reads back what it wrote, and a second write for a key replaces it rather than adding a
 * row. Key validation is the route's job, which is why nothing here refuses a key.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, plannerDayStoreRepo, setDb, type LearningHubDB } from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-plannerday-')), 'a.db') })
  setDb(db)
})

describe('an empty store', () => {
  it('lists nothing and answers null for a key that was never written', () => {
    expect(plannerDayStoreRepo.listPlannerDayStore({ database: db })).toEqual([])
    expect(plannerDayStoreRepo.getPlannerDayValue('plan', { database: db })).toBeNull()
  })
})

describe('writing a document', () => {
  it('stores the value exactly as given and returns the row it wrote', () => {
    const written = plannerDayStoreRepo.setPlannerDayValue('plan', '{"blocks":["read"]}', {
      database: db,
      now: '2026-12-07T10:00:00.000Z',
    })
    expect(written).toEqual({
      key: 'plan',
      value: '{"blocks":["read"]}',
      updatedAt: '2026-12-07T10:00:00.000Z',
    })
    expect(plannerDayStoreRepo.getPlannerDayValue('plan', { database: db })).toBe(
      '{"blocks":["read"]}',
    )
  })

  it('keeps a value with unicode and whitespace byte for byte', () => {
    const value = '  مفتاح: قيمة\n{"a": 1}  '
    plannerDayStoreRepo.setPlannerDayValue('unicode', value, { database: db })
    expect(plannerDayStoreRepo.getPlannerDayValue('unicode', { database: db })).toBe(value)
  })

  it('replaces the row for a key instead of adding a second one', () => {
    plannerDayStoreRepo.setPlannerDayValue('plan', '{"blocks":[]}', { database: db })
    const rows = plannerDayStoreRepo.listPlannerDayStore({ database: db })
    expect(rows.filter((r) => r.key === 'plan')).toHaveLength(1)
    expect(rows.find((r) => r.key === 'plan')?.value).toBe('{"blocks":[]}')
  })

  it('lists every stored key', () => {
    const keys = plannerDayStoreRepo
      .listPlannerDayStore({ database: db })
      .map((r) => r.key)
      .sort()
    expect(keys).toEqual(['plan', 'unicode'])
  })
})
