/** Enrolment rows: who may enrol per course state, leaving, approval and the learner's list. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/enrollments')
let db: import('../src/index').LearningHubDB
let S: typeof import('../src/schema')
let mkCourse: (mode?: 'open' | 'invite' | 'approval') => number
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const DAY = 86_400_000

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-enr-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/enrollments')
  S = await import('../src/schema')
  const { enrollments, courses, tracks } = S
  db.delete(enrollments).run()
  db.delete(courses).run()
  db.delete(tracks).run()
  const track = db.insert(tracks).values({ title: 'Maths' }).returning({ id: tracks.id }).all()[0]!
  let n = 0
  mkCourse = (mode = 'open') => {
    n += 1
    return db
      .insert(courses)
      .values({ trackId: track.id, title: `Course ${n}`, enrollmentMode: mode, language: 'en' })
      .returning({ id: courses.id })
      .all()[0]!.id
  }
})

describe('who may enrol', () => {
  it('refuses a draft course, then enrols once it is published', () => {
    const id = mkCourse()
    expect(R.enrolInCourse({ courseId: id, userId: 'u1' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'not_published' },
    })
    expect(R.publishCourse(id, NOW, db).ok).toBe(true)
    expect(R.enrolInCourse({ courseId: id, userId: 'u1' }, NOW, db)).toEqual({
      ok: true,
      state: 'active',
      at: NOW,
      restarted: false,
    })
    expect(R.enrolInCourse({ courseId: id, userId: 'u1' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'already_enrolled' },
    })
    const view = R.courseEnrolmentView(id, 'u1', NOW, db)!
    expect(view.availability).toEqual({ kind: 'enrolled' })
    expect(view.record!.enrolledAt).toBe(NOW)
    expect(view.leaveStatement).toContain('90 days')
  })

  it('records a request on a course by approval and approves it', () => {
    const id = mkCourse('approval')
    R.publishCourse(id, NOW, db)
    expect(R.enrolInCourse({ courseId: id, userId: 'u2' }, NOW, db)).toMatchObject({
      ok: true,
      state: 'requested',
    })
    expect(R.listCourseEnrolments(id, db)).toEqual([
      { userId: 'u2', state: 'requested', requestedAt: NOW, enrolledAt: null },
    ])
    expect(R.approveEnrolment({ courseId: id, userId: 'u2' }, NOW + DAY, db)).toEqual({
      ok: true,
      at: NOW + DAY,
    })
    expect(R.listCourseEnrolments(id, db)[0]).toMatchObject({
      state: 'active',
      requestedAt: NOW,
      enrolledAt: NOW + DAY,
    })
  })

  it('lists published courses only, so a draft never appears in the catalogue', () => {
    const draft = mkCourse()
    const live = mkCourse('approval')
    R.publishCourse(live, NOW, db)
    expect(R.listEnrolableCourses({ workspaceId: null }, db)).toEqual([
      {
        courseId: live,
        title: 'Course 2',
        availability: { kind: 'by_approval' },
        unstaffed: false,
      },
    ])
    expect(
      R.listEnrolableCourses({ workspaceId: null }, db).some((c) => c.courseId === draft),
    ).toBe(false)
  })

  it('needs an invite for a course by invite', () => {
    const id = mkCourse('invite')
    R.publishCourse(id, NOW, db)
    expect(R.enrolInCourse({ courseId: id, userId: 'u3' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'invite_required' },
    })
    expect(R.enrolInCourse({ courseId: id, userId: 'u3', invited: true }, NOW, db)).toMatchObject({
      ok: true,
      state: 'active',
    })
  })
})

describe('leaving and the list', () => {
  it('keeps progress readable for 90 days and lists each course with its activity', () => {
    const a = mkCourse()
    const b = mkCourse()
    R.publishCourse(a, NOW, db)
    R.publishCourse(b, NOW, db)
    R.enrolInCourse({ courseId: a, userId: 'u4' }, NOW, db)
    R.enrolInCourse({ courseId: b, userId: 'u4' }, NOW, db)
    R.touchEnrolment(b, 'u4', NOW + 3 * DAY, db)
    expect(R.leaveCourse({ courseId: a, userId: 'u4' }, NOW + DAY, db)).toEqual({
      ok: true,
      at: NOW + DAY,
    })
    const listed = R.listLearnerCourses('u4', NOW + 2 * DAY, db)
    expect(listed.map((r) => [r.title, r.state])).toEqual([
      ['Course 2', 'active'],
      ['Course 1', 'left'],
    ])
    expect(listed[0]!.lastActivityAt).toBe(NOW + 3 * DAY)
    expect(listed[1]!.progressReadable).toBe(true)
    expect(R.listLearnerCourses('u4', NOW + 200 * DAY, db)[1]!.progressReadable).toBe(false)
  })

  it('an archived course keeps progress readable and opens no lesson', () => {
    const id = mkCourse()
    R.publishCourse(id, NOW, db)
    R.enrolInCourse({ courseId: id, userId: 'u5' }, NOW, db)
    expect(R.courseEnrolmentView(id, 'u5', NOW, db)!.lessonAccess).toEqual({ open: true })
    expect(R.archiveCourse(id, NOW + DAY, db)).toBe(true)
    const view = R.courseEnrolmentView(id, 'u5', NOW + 2 * DAY, db)!
    expect(view.lessonAccess).toEqual({ open: false, reason: 'archived' })
    expect(view.record!.state).toBe('active')
  })

  it('enrolment rows carry no price or payment field', () => {
    const id = mkCourse()
    R.publishCourse(id, NOW, db)
    R.enrolInCourse({ courseId: id, userId: 'u6' }, NOW, db)
    const row = db.select().from(S.enrollments).all()[0]!
    expect(Object.keys(row).sort()).toEqual(
      [
        'courseId',
        'enrolledAt',
        'id',
        'lastActivityAt',
        'leftAt',
        'requestedAt',
        'state',
        'userId',
      ].sort(),
    )
  })
})
