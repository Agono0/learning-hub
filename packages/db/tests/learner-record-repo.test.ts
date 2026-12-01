/** The learner's own record after a course closes (LMS-200): own work stays, the warning is once. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Repo from '../src/repos/learner-record'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-rec-')), 'r.db')

const DAY = 86_400_000
const NOW = 1_800_000_000_000
let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let repo: typeof Repo
let courseId = 0
let subId = 0

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  schema = await import('../src/schema')
  repo = await import('../src/repos/learner-record')
  const track = db.insert(schema.tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = db
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Drawing', endsAt: NOW - 340 * DAY })
    .returning()
    .all()[0]!.id
  const a = db
    .insert(schema.assignments)
    .values({ courseId, title: 'Still life', createdAt: NOW, updatedAt: NOW })
    .returning()
    .all()[0]!
  db.insert(schema.enrollments)
    .values({ courseId, userId: 'me', state: 'left', leftAt: NOW - 345 * DAY })
    .run()
  const mk = (userId: string, reference: string) =>
    db
      .insert(schema.submissions)
      .values({
        assignmentId: a.id,
        userId,
        text: 'my work',
        checksum: 'c',
        reference,
        submittedAt: NOW - 350 * DAY,
        deletedAt: userId === 'me' ? NOW - 10 * DAY : null,
      })
      .returning()
      .all()[0]!.id
  subId = mk('me', 'REF1')
  mk('classmate', 'REF2')
  db.insert(schema.feedback)
    .values({ submissionId: subId, overallNote: 'Good', total: 8, releasedAt: NOW - 300 * DAY })
    .run()
  db.insert(schema.gradeChanges)
    .values({
      submissionId: subId,
      previousTotal: 7,
      newTotal: 8,
      reason: 'rubric',
      actorId: 't',
      createdAt: NOW - 299 * DAY,
    })
    .run()
})

describe('learner record', () => {
  it('keeps own work readable after withdrawing and the course ending, even if a teacher removed it', () => {
    const r = repo.getCourseRecord(courseId, 'me', NOW, undefined, db)!
    expect(r.endReason).toBe('withdrawn')
    expect(r.submissions).toHaveLength(1)
    expect(r.submissions[0]!.removedFromCourse).toBe(true)
    expect(r.submissions[0]!.text).toBe('my work')
    expect(r.submissions[0]!.feedback?.overallNote).toBe('Good')
    expect(r.submissions[0]!.corrections[0]).toMatchObject({ previousTotal: 7, newTotal: 8 })
  })

  it("never includes a classmate's submission", () => {
    const r = repo.getCourseRecord(courseId, 'me', NOW, undefined, db)!
    expect(r.submissions.map((s) => s.reference)).toEqual(['REF1'])
    const other = repo.getCourseRecord(courseId, 'classmate', NOW, undefined, db)!
    expect(other.submissions.map((s) => s.reference)).toEqual(['REF2'])
  })

  it('hides feedback the teacher has not released, and its regrade history with it', () => {
    db.update(schema.feedback)
      .set({ releasedAt: null })
      .where(eq(schema.feedback.submissionId, subId))
      .run()
    const r = repo.getCourseRecord(courseId, 'me', NOW, undefined, db)!
    expect(r.submissions[0]!.feedback).toBeNull()
    expect(r.submissions[0]!.corrections).toEqual([])
    db.update(schema.feedback)
      .set({ releasedAt: NOW - 300 * DAY })
      .where(eq(schema.feedback.submissionId, subId))
      .run()
  })

  it('states the window and warns once, 30 days out, until the learner has read it', () => {
    const r = repo.getCourseRecord(courseId, 'me', NOW, undefined, db)!
    expect(r.windowDays).toBe(365)
    expect(r.retention.phase).toBe('readable')
    expect(r.warningDue).toBe(true)
    expect(repo.acknowledgeWarning(courseId, 'me', NOW, undefined, db)).toEqual({ ok: true })
    expect(repo.getCourseRecord(courseId, 'me', NOW, undefined, db)!.warningDue).toBe(false)
    expect(repo.acknowledgeWarning(courseId, 'me', NOW, undefined, db).ok).toBe(false)
  })

  it('reads the window from the configuration it is given', () => {
    const r = repo.getCourseRecord(courseId, 'me', NOW, { windowDays: 90, warnDaysBefore: 7 }, db)!
    expect(r.retention.phase).toBe('expired')
    expect(r.windowDays).toBe(90)
  })

  it('has no record for an unknown course and an empty one for a stranger', () => {
    expect(repo.getCourseRecord(9999, 'me', NOW, undefined, db)).toBeNull()
    const r = repo.getCourseRecord(courseId, 'stranger', NOW, undefined, db)!
    expect(r.submissions).toEqual([])
    expect(r.enrolled).toBe(false)
  })
})
