/**
 * PLN-230 rule 4: a viewer with the link sees the plan as of the last publish, not live edits, and
 * the page shows the publish time.
 *
 * The read used to build its payload from the current `study_plans` rows, so "published" described
 * something the code did not do: mark a lesson done after sending the link and the numbers moved
 * under a page someone already had open. The snapshot is now taken when the share is created and
 * stored on the share row, and these tests hold it there.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  courses,
  createPlanShare,
  examDates,
  getDb,
  lessons,
  planShares,
  readSharedPlan,
  studyPlans,
  tracks,
  units,
} from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-share-freeze-')), 'freeze.db')

let owner: TestOwner
let planId = 0
let courseId = 0

beforeAll(async () => {
  const { initDb } = await import('@learning-hub/db')
  await initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner()
  const db = getDb()
  const trackId = db.insert(tracks).values({ title: 'Track' }).returning().all()[0]!.id
  courseId = db.insert(courses).values({ trackId, title: 'Biology' }).returning().all()[0]!.id
  const unitId = db.insert(units).values({ courseId, title: 'Cells' }).returning().all()[0]!.id
  db.insert(lessons).values({ unitId, title: 'Membranes' }).run()
  db.insert(lessons).values({ unitId, title: 'Nucleus' }).run()
  db.insert(examDates).values({ courseId, title: 'Midterm', date: '2027-03-01' }).run()
  planId = db
    .insert(studyPlans)
    .values({
      weeklyMinutes: 300,
      restDay: 6,
      plan: {
        weeks: 4,
        weeklyMinutes: 300,
        restDay: 6,
        blocks: [{ day: 0, minutes: 60, courseId, label: 'Biology' }],
      } as never,
    })
    .returning()
    .all()[0]!.id
})

const read = (token: string, now: number) =>
  readSharedPlan({ token, signedInHandle: null, today: '2026-12-05', now })

describe('the published snapshot', () => {
  it('a share keeps the plan it was published with, after the owner edits the plan', async () => {
    const made = createPlanShare({
      planId,
      actorId: owner.actorId,
      visibility: 'link',
      scope: { includeExamDate: true, includeTargets: true },
    })
    if (!made.ok) throw new Error(made.refusal)
    const before = read(made.token, 1_800_000_000_000)
    if (!before.found) throw new Error('expected a payload')
    const published = before.payload

    // The owner goes on studying: one lesson done, one more unit added, the plan rewritten, and
    // even the plan row's updatedAt moves (which is what "publish time" used to be read from).
    const db = getDb()
    const [first] = db.select().from(lessons).limit(1).all()
    db.update(lessons)
      .set({ completedAt: '2026-12-04T10:00:00.000Z' })
      .where(eq(lessons.id, first!.id))
      .run()
    const unitId = db.insert(units).values({ courseId, title: 'Genetics' }).returning().all()[0]!.id
    db.insert(lessons).values({ unitId, title: 'Alleles' }).run()
    db.update(studyPlans)
      .set({
        weeklyMinutes: 600,
        plan: {
          weeks: 6,
          weeklyMinutes: 600,
          restDay: 6,
          blocks: [{ day: 0, minutes: 600, courseId, label: 'Biology and Chemistry' }],
        } as never,
      })
      .where(eq(studyPlans.id, planId))
      .run()

    const after = read(made.token, 1_800_000_100_000)
    if (!after.found) throw new Error('expected a payload')
    expect(after.payload).toEqual(published)
    expect(after.payload.completion).toEqual({ done: 0, total: 2 })
    expect(after.payload.blocks?.[0]?.title).toBe('Biology')
  })

  it('the publish time is the publish, and a later read does not restamp it', async () => {
    const made = createPlanShare({ planId, actorId: owner.actorId, visibility: 'link' })
    if (!made.ok) throw new Error(made.refusal)
    const first = read(made.token, 1_800_000_000_000)
    const later = read(made.token, 1_900_000_000_000)
    if (!first.found || !later.found) throw new Error('expected a payload')
    expect(later.payload.publishedAt).toBe(first.payload.publishedAt)
  })

  it('a share with no stored snapshot freezes on its first read and never moves again', () => {
    const made = createPlanShare({ planId, actorId: owner.actorId, visibility: 'link' })
    if (!made.ok) throw new Error(made.refusal)
    const db = getDb()
    // A share created before migration 730 has no snapshot. That is the only way to reach the path.
    db.update(planShares).set({ snapshot: null }).where(eq(planShares.id, made.share.id)).run()

    const frozen = read(made.token, 1_800_000_000_000)
    if (!frozen.found) throw new Error('expected a payload')
    db.update(studyPlans).set({ weeklyMinutes: 900 }).where(eq(studyPlans.id, planId)).run()
    const again = read(made.token, 1_800_000_100_000)
    if (!again.found) throw new Error('expected a payload')
    expect(again.payload).toEqual(frozen.payload)
    const row = db.select().from(planShares).where(eq(planShares.id, made.share.id)).get()
    expect(row?.snapshot).toBeTruthy()
  })
})
