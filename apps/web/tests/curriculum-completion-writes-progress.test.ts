/**
 * The curriculum page's completion checkbox writes the learner's own progress row.
 *
 * The PATCH used to set only `lessons.completedAt`, the mirror the aggregate counters read, so the
 * page that ticked a lesson and the page that studies it disagreed: the lesson view said not
 * started, and a second tick earned nothing because `firstTime` read the mirror the first tick had
 * set. Completion goes through `completeLesson` / `reopenLesson` now, the same writers the lesson
 * route uses.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { sql } from 'drizzle-orm'
import {
  courses,
  getDb,
  getLessonView,
  lessonProgress,
  lessons,
  tracks,
  units,
  xpEvents,
} from '@learning-hub/db'
import { XP_REWARDS } from '@learning-hub/core/xp'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-curriculum-progress-')), 'p.db')

let route: typeof import('@/server/handlers/curriculum/route')
let owner: TestOwner

beforeAll(async () => {
  route = await import('@/server/handlers/curriculum/route')
  owner = await makeTestOwner()
})

function seedLesson(): number {
  const db = getDb()
  const trackId = db.insert(tracks).values({ title: 'Track' }).returning().all()[0]!.id
  const courseId = db.insert(courses).values({ trackId, title: 'Biology' }).returning().all()[0]!.id
  const unitId = db.insert(units).values({ courseId, title: 'Cells' }).returning().all()[0]!.id
  return db.insert(lessons).values({ unitId, title: 'Membranes' }).returning().all()[0]!.id
}

const xpTotal = (): number =>
  getDb()
    .select({ total: sql<number>`coalesce(sum(${xpEvents.amount}), 0)` })
    .from(xpEvents)
    .get()!.total

const tick = (lessonId: number, complete: boolean) =>
  route.PATCH(owner.request('/api/curriculum', { method: 'PATCH', json: { lessonId, complete } }))

describe('curriculum page completion', () => {
  it('writes the learner row, so the lesson view agrees with the page that ticked it', async () => {
    const lessonId = seedLesson()
    expect((await tick(lessonId, true)).status).toBe(200)

    const row = getDb()
      .select()
      .from(lessonProgress)
      .all()
      .find((p) => p.lessonId === lessonId && p.userId === owner.actorId)
    expect(row?.status).toBe('completed')
    expect(getLessonView({ workspaceId: null }, lessonId, owner.actorId)?.status).toBe('completed')
  })

  it('awards once across tick, untick and tick again', async () => {
    const lessonId = seedLesson()
    const before = xpTotal()
    expect((await tick(lessonId, true)).status).toBe(200)
    expect(xpTotal() - before).toBe(XP_REWARDS.lesson)
    expect((await tick(lessonId, false)).status).toBe(200)
    expect(getLessonView({ workspaceId: null }, lessonId, owner.actorId)?.status).not.toBe('completed')
    expect((await tick(lessonId, true)).status).toBe(200)
    expect(getLessonView({ workspaceId: null }, lessonId, owner.actorId)?.status).toBe('completed')
    expect(xpTotal() - before).toBe(XP_REWARDS.lesson)
  })
})
