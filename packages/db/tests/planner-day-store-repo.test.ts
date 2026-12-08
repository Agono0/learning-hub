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

/**
 * One document per seat (#8197). The table held one row per key for the whole install, so a member's
 * energy fit replaced the owner's and two workspaces shared one night guard. The rule these pin: a
 * row is either the install's own or one seat's, a seat's write never touches the install's, and a
 * seat that has never written a key reads the install's rather than nothing.
 */
describe('one document per seat', () => {
  const SEAT = { workspaceId: 'ws-a', learnerId: 'actor-a' }
  const OTHER_SEAT = { workspaceId: 'ws-b', learnerId: 'actor-b' }

  it("keeps a seat's document out of the install's own", () => {
    plannerDayStoreRepo.setPlannerDayValue('energyFit', '{"install":true}', { database: db })
    plannerDayStoreRepo.setPlannerDayValue('energyFit', '{"seat":true}', {
      database: db,
      scope: SEAT,
    })
    expect(plannerDayStoreRepo.getPlannerDayValue('energyFit', { database: db })).toBe(
      '{"install":true}',
    )
    expect(
      plannerDayStoreRepo.getPlannerDayValue('energyFit', { database: db, scope: SEAT }),
    ).toBe('{"seat":true}')
  })

  it('keeps two seats in different workspaces apart', () => {
    plannerDayStoreRepo.setPlannerDayValue('windows', '[{"from":"09:00"}]', {
      database: db,
      scope: SEAT,
    })
    plannerDayStoreRepo.setPlannerDayValue('windows', '[{"from":"14:00"}]', {
      database: db,
      scope: OTHER_SEAT,
    })
    expect(
      plannerDayStoreRepo.getPlannerDayValue('windows', { database: db, scope: SEAT }),
    ).toBe('[{"from":"09:00"}]')
    expect(
      plannerDayStoreRepo.getPlannerDayValue('windows', { database: db, scope: OTHER_SEAT }),
    ).toBe('[{"from":"14:00"}]')
  })

  it("answers a seat that has written nothing with the install's document, and null for a key nobody wrote", () => {
    expect(
      plannerDayStoreRepo.getPlannerDayValue('energyFit', { database: db, scope: OTHER_SEAT }),
    ).toBe('{"install":true}')
    expect(
      plannerDayStoreRepo.getPlannerDayValue('guard', { database: db, scope: OTHER_SEAT }),
    ).toBeNull()
  })

  it("lists the seat's documents over the install's, key by key", () => {
    const rows = plannerDayStoreRepo.listPlannerDayStore({ database: db, scope: SEAT })
    const byKey = new Map(rows.map((row) => [row.key, row.value]))
    // The seat's own where it has one...
    expect(byKey.get('energyFit')).toBe('{"seat":true}')
    // ...and nothing invented for a key neither of them wrote.
    expect(byKey.get('guard')).toBeUndefined()
    expect(byKey.get('plan')).toBe('{"blocks":[]}')
  })

  it("lists only the install's own rows for the install itself", () => {
    const keys = plannerDayStoreRepo
      .listPlannerDayStore({ database: db })
      .map((row) => row.key)
      .sort()
    expect(keys).toEqual(['energyFit', 'plan', 'unicode'])
  })
})
