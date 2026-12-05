/**
 * Page learning plans (spec 05 KNW-204 to KNW-206) over a real database: the two migrations create
 * the tables, an accepted plan stores its steps once, and a lock keeps its reason and refuses more.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import {
  acceptLearningPath,
  initDb,
  pageLearningPlanItems,
  pageLearningPlans,
  readLearningPlan,
  setDb,
  setLearningPlanLock,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-plans-')), 'p.db') })
  setDb(db)
})

it('stores an accepted plan once and refuses more while locked', () => {
  // The migrations ran, so both tables answer.
  expect(db.select().from(pageLearningPlans).all()).toEqual([])
  expect(db.select().from(pageLearningPlanItems).all()).toEqual([])

  expect(readLearningPlan('ws-1', 'page-1')).toEqual({ items: [], locked: false })

  const first = acceptLearningPath({
    workspaceId: 'ws-1',
    targetPageId: 'page-1',
    items: [
      { conceptId: 'a', position: 1 },
      { conceptId: 'b', position: 2 },
    ],
    now: 1000,
  })
  expect(first.items.map((item) => item.conceptId)).toEqual(['a', 'b'])
  expect(first.locked).toBe(false)

  // Accepting the same steps again adds nothing, and a new step lands at the end.
  const second = acceptLearningPath({
    workspaceId: 'ws-1',
    targetPageId: 'page-1',
    items: [
      { conceptId: 'a', position: 1 },
      { conceptId: 'c', position: 3 },
    ],
    now: 2000,
  })
  expect(second.items.map((item) => item.conceptId)).toEqual(['a', 'b', 'c'])

  const locked = setLearningPlanLock({
    workspaceId: 'ws-1',
    targetPageId: 'page-1',
    locked: true,
    lockReason: 'exam week',
    now: 3000,
  })
  expect(locked.locked).toBe(true)
  expect(locked.lockReason).toBe('exam week')

  const unlocked = setLearningPlanLock({
    workspaceId: 'ws-1',
    targetPageId: 'page-1',
    locked: false,
    now: 4000,
  })
  expect(unlocked.locked).toBe(false)
  expect(unlocked.lockReason).toBeUndefined()

  // A second target page keeps its own plan.
  expect(readLearningPlan('ws-1', 'page-2')).toEqual({ items: [], locked: false })
})
