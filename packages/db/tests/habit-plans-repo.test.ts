/**
 * Habit plans repository (spec 08 file 04): defaults, saving, legacy log
 * merge, entry upsert and undo, and the context handed to the core rules.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  checkinHabit,
  createHabit,
  deleteHabitEntry,
  getHabitPlan,
  habitContextFor,
  initDb,
  listHabitEntries,
  saveHabitPlan,
  setDb,
  upsertHabitEntry,
  validateHabitPlanPatch,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-habit-plans-'))
  db = await initDb({ path: join(tmp, 'plans.db') })
  setDb(db)
})

describe('habit plans', () => {
  it('a habit without a plan reads as daily defaults', () => {
    const h = createHabit({ name: 'Read' }, { db })
    expect(getHabitPlan(h.id, { db })).toBeNull()
    const ctx = habitContextFor(h.createdAt, null)
    expect(ctx.schedule).toEqual({ type: 'daily' })
    expect(ctx.weekStart).toBe(1)
  })

  it('saves and updates a plan, keeping the creation day', () => {
    const h = createHabit({ name: 'Walk' }, { db })
    saveHabitPlan(
      h.id,
      { schedule: { type: 'timesPerWeek', times: 3 }, lateNight: true },
      '2026-09-01',
      { db },
    )
    const plan = saveHabitPlan(
      h.id,
      { reminderMinutes: 480, target: { unit: 'minutes', value: 20 } },
      '2026-09-09',
      { db },
    )
    expect(plan.createdOn).toBe('2026-09-01')
    expect(plan.schedule).toEqual({ type: 'timesPerWeek', times: 3 })
    expect(plan.lateNight).toBe(true)
    expect(plan.target).toEqual({ unit: 'minutes', value: 20 })
    const cleared = saveHabitPlan(h.id, { target: null }, '2026-09-10', { db })
    expect(cleared.target).toBeNull()
  })

  it('validates a patch with the core rules', () => {
    expect(validateHabitPlanPatch({ schedule: { type: 'timesPerWeek', times: 9 } }).length).toBe(1)
    expect(validateHabitPlanPatch({ reminderMinutes: 2000 }).length).toBe(1)
    expect(validateHabitPlanPatch({ reminderMinutes: 480 })).toEqual([])
  })

  it('merges legacy logs with entries, and an entry wins on the same day', () => {
    const h = createHabit({ name: 'Stretch' }, { db })
    checkinHabit({ habitId: h.id, date: '2026-09-01', now: new Date('2026-09-01T10:00:00Z'), db })
    upsertHabitEntry({ habitId: h.id, localDate: '2026-09-01', state: 'skipped' }, { db })
    upsertHabitEntry({ habitId: h.id, localDate: '2026-09-02', state: 'done', value: 5 }, { db })
    const list = listHabitEntries(h.id, { db })
    expect(list.map((e) => [e.localDate, e.state])).toEqual([
      ['2026-09-01', 'skipped'],
      ['2026-09-02', 'done'],
    ])
    expect(list[1]!.value).toBe(5)
  })

  it('undo removes an entry and reports when nothing was there', () => {
    const h = createHabit({ name: 'Journal' }, { db })
    upsertHabitEntry({ habitId: h.id, localDate: '2026-09-03', state: 'done' }, { db })
    expect(deleteHabitEntry(h.id, '2026-09-03', { db })).toBe(true)
    expect(deleteHabitEntry(h.id, '2026-09-03', { db })).toBe(false)
    expect(listHabitEntries(h.id, { db })).toEqual([])
  })
})
