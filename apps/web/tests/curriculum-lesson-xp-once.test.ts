/**
 * Lesson completion XP lands once per lesson, whatever the client does to the completion flag.
 *
 * `PATCH /api/curriculum` clears `lessons.completedAt` when the body says `complete: false`, so
 * complete, uncomplete and complete again used to append a second `xp_events` row and inflate the
 * total a learner sees. The award is keyed per lesson now (`awardXp` `dedupeKey`, a partial unique
 * index on `xp_events`), so the repeat inserts nothing.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { sql } from 'drizzle-orm'
import { courses, getDb, lessons, tracks, units, xpEvents } from '@learning-hub/db'
import { XP_REWARDS } from '@learning-hub/core/xp'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-lesson-xp-')), 'lesson-xp.db')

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

/** The number the learner is shown: the sum of every `xp_events` row. */
const xpTotal = (): number =>
  getDb()
    .select({ total: sql<number>`coalesce(sum(${xpEvents.amount}), 0)` })
    .from(xpEvents)
    .get()!.total

const setComplete = (lessonId: number, complete: boolean) =>
  route.PATCH(owner.request('/api/curriculum', { method: 'PATCH', json: { lessonId, complete } }))

describe('lesson completion XP', () => {
  it('awards once across complete, uncomplete and complete again', async () => {
    const lessonId = seedLesson()

    expect((await setComplete(lessonId, true)).status).toBe(200)
    expect(xpTotal()).toBe(XP_REWARDS.lesson)

    expect((await setComplete(lessonId, false)).status).toBe(200)
    expect((await setComplete(lessonId, true)).status).toBe(200)

    // The cycle above is the whole defect: one lesson, one award.
    expect(xpTotal()).toBe(XP_REWARDS.lesson)
  })
})
