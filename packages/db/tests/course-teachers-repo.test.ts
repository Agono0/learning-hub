/**
 * The teaching roster (LMS-056, LMS-205): the only teacher leaves and the course becomes unstaffed,
 * enrolment pauses, the learner's marks and their attribution stay, and adding a teacher back
 * restores the course with the audit recording both.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-teach-')), 'r.db')

let T: typeof import('../src/repos/course-teachers')
let E: typeof import('../src/repos/enrollments')
let L: typeof import('../src/repos/learning')
let R: typeof import('../src/repos/learner-record')
let db: import('../src/index').LearningHubDB
let S: typeof import('../src/schema')

const NOW = Date.UTC(2026, 11, 1, 9, 0)
let courseId = 0

beforeEach(async () => {
  const { getDb } = await import('../src/index')
  db = getDb()
  T = await import('../src/repos/course-teachers')
  E = await import('../src/repos/enrollments')
  L = await import('../src/repos/learning')
  R = await import('../src/repos/learner-record')
  S = await import('../src/schema')
  db.delete(S.courseTeacherAudit).run()
  db.delete(S.courseTeachers).run()
  db.delete(S.feedback).run()
  db.delete(S.submissions).run()
  db.delete(S.assignments).run()
  db.delete(S.enrollments).run()
  db.delete(S.courses).run()
  db.delete(S.tracks).run()
  const track = db.insert(S.tracks).values({ title: 'Maths' }).returning().all()[0]!
  courseId = db
    .insert(S.courses)
    .values({
      trackId: track.id,
      title: 'Algebra',
      language: 'en',
      publishedAt: NOW - 1000,
      enrollmentMode: 'open',
    })
    .returning()
    .all()[0]!.id
})

/** A learner with a released mark from the teacher who is about to leave. */
function seedLearnerWithMark(teacherId: string): void {
  db.insert(S.enrollments)
    .values({ courseId, userId: 'learner', state: 'active', enrolledAt: NOW - 900 })
    .run()
  const assignment = db
    .insert(S.assignments)
    .values({ courseId, title: 'Set 1', createdAt: NOW - 800, updatedAt: NOW - 800 })
    .returning()
    .all()[0]!
  const submission = db
    .insert(S.submissions)
    .values({
      assignmentId: assignment.id,
      userId: 'learner',
      text: 'my work',
      checksum: 'c1',
      reference: 'R1',
      submittedAt: NOW - 700,
    })
    .returning()
    .all()[0]!
  db.insert(S.feedback)
    .values({
      submissionId: submission.id,
      overallNote: 'Solid',
      total: 7,
      releasedAt: NOW - 600,
      releasedBy: teacherId,
    })
    .run()
}

describe('the only teacher leaves', () => {
  it('marks the course unstaffed, pauses enrolment and leaves every mark in place', () => {
    const added = T.addCourseTeacher(
      {
        courseId,
        teacherId: 't-nadia',
        teacherName: 'Nadia',
        role: 'owner',
        actorId: 't-nadia',
      },
      NOW - 500,
      db,
    )
    expect(added).toMatchObject({ ok: true, restaffed: false })
    seedLearnerWithMark('t-nadia')
    const before = R.getCourseRecord(courseId, 'learner', NOW, undefined, db)!
    expect(before.submissions[0]!.feedback!.givenBy).toEqual({
      teacherId: 't-nadia',
      name: 'Nadia',
    })

    const removed = T.removeCourseTeacher(
      { courseId, teacherId: 't-nadia', actorId: 't-nadia', actorRole: 'owner' },
      NOW,
      db,
    )
    expect(removed).toEqual({ ok: true, unstaffed: true })
    expect(T.courseIsUnstaffed(courseId, db)).toBe(true)

    // Nothing is deleted: the row is still there with the day they left.
    const roster = T.listTeachingRoster(courseId, db)
    expect(roster).toHaveLength(1)
    expect(roster[0]!.removedAt).toBe(NOW)
    expect(roster[0]!.teacherName).toBe('Nadia')

    // New enrolments pause, and the page states why.
    expect(E.enrolInCourse({ courseId, userId: 'newcomer' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'unstaffed' },
    })
    const view = E.courseEnrolmentView(courseId, 'newcomer', NOW, db)!
    expect(view.availability).toEqual({ kind: 'closed', reason: 'unstaffed' })

    // The catalogue keeps the course and marks it unstaffed.
    const listed = E.listEnrolableCourses({ workspaceId: null }, db).find(
      (c) => c.courseId === courseId,
    )!
    expect(listed.unstaffed).toBe(true)
    expect(listed.availability).toEqual({ kind: 'closed', reason: 'unstaffed' })
    expect(
      L.listCourses({ workspaceId: null }, 'me', db).find((c) => c.id === courseId)!.unstaffed,
    ).toBe(true)

    // The learner still reads their own record, with the mark unchanged and its author named.
    const after = R.getCourseRecord(courseId, 'learner', NOW, undefined, db)!
    expect(after.unstaffed).toBe(true)
    expect(after.submissions).toHaveLength(1)
    expect(after.submissions[0]!.feedback).toMatchObject({
      total: 7,
      overallNote: 'Solid',
      givenBy: { teacherId: 't-nadia', name: 'Nadia' },
    })
    // Their enrolment is untouched, so their lessons still open.
    expect(view.lessonAccess).toEqual({ open: false, reason: 'not_enrolled' })
    const own = E.courseEnrolmentView(courseId, 'learner', NOW, db)!
    expect(own.availability).toEqual({ kind: 'enrolled' })
    expect(own.lessonAccess).toEqual({ open: true })
  })

  it('records the departure and the return in the audit, and restores the course', () => {
    T.addCourseTeacher(
      { courseId, teacherId: 't-nadia', teacherName: 'Nadia', role: 'owner', actorId: 't-nadia' },
      NOW - 500,
      db,
    )
    T.removeCourseTeacher(
      { courseId, teacherId: 't-nadia', actorId: 't-nadia', actorRole: 'owner' },
      NOW,
      db,
    )
    const back = T.addCourseTeacher(
      {
        courseId,
        teacherId: 't-sam',
        teacherName: 'Sam',
        role: 'co_teacher',
        actorId: 't-nadia',
      },
      NOW + 100,
      db,
    )
    expect(back).toMatchObject({ ok: true, restaffed: true })
    expect(T.courseIsUnstaffed(courseId, db)).toBe(false)
    expect(E.enrolInCourse({ courseId, userId: 'newcomer' }, NOW + 200, db)).toMatchObject({
      ok: true,
      state: 'active',
    })
    const audit = T.teachingAudit(courseId, db)
    expect(audit.map((row) => `${row.action}:${row.teacherId}`)).toEqual([
      'added:t-sam',
      'removed:t-nadia',
      'added:t-nadia',
    ])
    expect(audit[0]!.actorId).toBe('t-nadia')
  })

  it('refuses a duplicate teacher and a co-teacher removing the owner', () => {
    T.addCourseTeacher(
      { courseId, teacherId: 't-nadia', teacherName: 'Nadia', role: 'owner', actorId: 't-nadia' },
      NOW,
      db,
    )
    expect(
      T.addCourseTeacher(
        { courseId, teacherId: 't-nadia', teacherName: 'Nadia', role: 'owner', actorId: 't-nadia' },
        NOW,
        db,
      ),
    ).toEqual({ ok: false, code: 'already_teaching' })
    T.addCourseTeacher(
      { courseId, teacherId: 't-sam', teacherName: 'Sam', role: 'co_teacher', actorId: 't-nadia' },
      NOW,
      db,
    )
    expect(
      T.removeCourseTeacher(
        { courseId, teacherId: 't-nadia', actorId: 't-sam', actorRole: 'co_teacher' },
        NOW + 1,
        db,
      ),
    ).toEqual({ ok: false, code: 'cannot_remove_owner' })
    expect(
      T.removeCourseTeacher(
        { courseId, teacherId: 't-nobody', actorId: 't-nadia', actorRole: 'owner' },
        NOW + 1,
        db,
      ),
    ).toEqual({ ok: false, code: 'not_teaching' })
    expect(T.courseIsUnstaffed(courseId, db)).toBe(false)
  })

  it('never calls a course with no recorded teacher unstaffed', () => {
    expect(T.teachingLineFor(courseId, db)).toEqual({
      recorded: false,
      current: [],
      departed: [],
      unstaffed: false,
    })
    expect(E.enrolInCourse({ courseId, userId: 'newcomer' }, NOW, db)).toMatchObject({ ok: true })
  })
})
