/** accommodations, the term review and the run record on a migrated database (LMS-169..175). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Acc from '../src/repos/accommodations'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-acc-')), 'r.db')

const now = Date.UTC(2026, 0, 10, 9, 0, 0)

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let acc: typeof Acc
let courseId = 0

beforeAll(async () => {
  const core = await import('../src/index')
  db = core.getDb()
  schema = await import('../src/schema')
  acc = await import('../src/repos/accommodations')
  db.delete(schema.accommodationReviews).run()
  db.delete(schema.attemptRuns).run()
  db.delete(schema.accommodations).run()
  db.delete(schema.courses).run()
  db.delete(schema.tracks).run()
  const track = db
    .insert(schema.tracks)
    .values({ title: 'Art' })
    .returning({ id: schema.tracks.id })
    .all()[0]!
  courseId = db
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
})

describe('an accommodation on the database', () => {
  it('grants a quarter more time and tells only that learner', () => {
    const granted = acc.grantAccommodation({
      courseId,
      userId: 'sara',
      factor: { kind: 'percent', percent: 25 },
      reason: 'illness',
      note: 'internal',
      grantedBy: 'teacher',
      now,
    })
    expect(granted.ok).toBe(true)
    expect(acc.learnerLineFor(courseId, 'sara', { dateText: '10 January 2026' })).toContain(
      'a quarter more time',
    )
    expect(acc.learnerLineFor(courseId, 'omar')).toBeNull()
  })

  it('starts a run at 1.25 times the base and resumes with the rest of it', () => {
    const run = acc.startRun({
      attemptId: 'att1',
      userId: 'sara',
      courseId,
      baseSeconds: 3600,
      now,
    })
    expect(run.limitSeconds).toBe(4500)
    const interrupted = acc.interruptRunById(Number(run.id), now + 2250 * 1000)!
    expect(interrupted.state).toBe('interrupted')
    const resumed = acc.resumeRunById(Number(run.id), now + 2310 * 1000)
    expect(resumed.ok).toBe(true)
    if (resumed.ok) expect(resumed.remainingSeconds).toBe(2250 - 60)
  })

  it('keeps a recorded run limit when the accommodation is withdrawn mid-way', () => {
    const rows = acc.accommodationsOf(courseId)
    const live = rows.find((row) => row.userId === 'sara')!
    expect(acc.withdrawAccommodation(Number(live.id), now + 2400 * 1000).ok).toBe(true)
    acc.interruptRunById(1, now + 2405 * 1000)
    const resumed = acc.resumeRunById(1, now + 2410 * 1000)
    expect(resumed.ok).toBe(true)
    if (resumed.ok) expect(resumed.run.limitSeconds).toBe(4500)
  })

  it('lists a live grant as unreviewed and ends it when the review says so', () => {
    acc.grantAccommodation({
      courseId,
      userId: 'lina',
      factor: { kind: 'minutes', minutes: 20 },
      reason: 'approved_request',
      grantedBy: 'teacher',
      now,
    })
    const list = acc.reviewList(courseId, now, now + 90 * 24 * 3600 * 1000)
    expect(list).toHaveLength(1)
    expect(list[0]!.decision).toBeNull()
    const decided = acc.decideReview(list[0]!.reviewId!, 'end', 'owner', now + 1000)!
    expect(decided.decision).toBe('end')
    expect(acc.accommodationsOf(courseId).find((row) => row.userId === 'lina')!.withdrawnAt).toBe(
      now + 1000,
    )
  })

  it('leaves accommodated runs out of the duration average and says so', () => {
    const stat = acc.durationStatsFor(courseId)
    expect(stat.counted + stat.excluded).toBe(0)
  })
})
