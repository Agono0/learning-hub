/**
 * `courseOfSubmission`: the course a submission belongs to, which a route needs before it can ask that
 * course's teaching roster.
 *
 * The three cases that matter are the three a route can get wrong: the submission's own course, a
 * submission that belongs to a different course (it must answer that course, never the one the caller
 * happens to be looking at), and an id that does not exist (null, not a throw, so the caller answers
 * the same refusal a missing row already gets).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-course-of-submission-')), 'r.db')

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let courseOfSubmission: typeof import('../src/repos/submissions').courseOfSubmission
let learnerOfSubmission: typeof import('../src/repos/submissions').learnerOfSubmission
let firstCourse = 0
let firstAssignment = 0
let firstSubmission = 0
let secondCourse = 0
let secondAssignment = 0
let secondSubmission = 0

beforeAll(async () => {
  const mod = await import('../src/index')
  db = mod.getDb()
  schema = await import('../src/schema')
  const repo = await import('../src/repos/submissions')
  courseOfSubmission = repo.courseOfSubmission
  learnerOfSubmission = repo.learnerOfSubmission
  db.delete(schema.submissions).run()
  db.delete(schema.assignments).run()
  db.delete(schema.courses).run()
  db.delete(schema.tracks).run()
  const track = db
    .insert(schema.tracks)
    .values({ title: 'Science' })
    .returning({ id: schema.tracks.id })
    .all()[0]!
  const course = (title: string) =>
    db
      .insert(schema.courses)
      .values({ trackId: track.id, title })
      .returning({ id: schema.courses.id })
      .all()[0]!.id
  const assignment = (courseId: number, title: string) =>
    db
      .insert(schema.assignments)
      .values({
        courseId,
        title,
        dueAt: Date.now() + 3_600_000,
        zone: 'Africa/Cairo',
        pointsMax: 20,
        state: 'published',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      })
      .returning({ id: schema.assignments.id })
      .all()[0]!.id
  const submission = (assignmentId: number, reference: string) =>
    db
      .insert(schema.submissions)
      .values({
        assignmentId,
        userId: 'default',
        kind: 'text',
        text: 'notes',
        files: [],
        checksum: 'c'.repeat(64),
        reference,
        submittedAt: Date.now(),
        versionNo: 1,
      })
      .returning({ id: schema.submissions.id })
      .all()[0]!.id

  firstCourse = course('Physics')
  firstAssignment = assignment(firstCourse, 'Falling bodies')
  firstSubmission = submission(firstAssignment, 'AB12-CD34')
  secondCourse = course('Chemistry')
  secondAssignment = assignment(secondCourse, 'Titration')
  secondSubmission = submission(secondAssignment, 'EF56-GH78')
})

describe('courseOfSubmission', () => {
  it('resolves a submission to its own course and assignment', () => {
    expect(courseOfSubmission(firstSubmission)).toEqual({
      courseId: firstCourse,
      assignmentId: firstAssignment,
    })
  })

  it('answers the other course for a submission that belongs to it', () => {
    // The failure this prevents is a route that resolves any submission to the course it was asked
    // about: the second submission must answer the second course, not the first one.
    expect(courseOfSubmission(secondSubmission)).toEqual({
      courseId: secondCourse,
      assignmentId: secondAssignment,
    })
    expect(courseOfSubmission(secondSubmission)?.courseId).not.toBe(firstCourse)
  })

  it('answers null for an id that does not exist rather than throwing', () => {
    expect(courseOfSubmission(987654321)).toBeNull()
  })
})

describe('learnerOfSubmission', () => {
  it('answers the learner the submission belongs to', () => {
    expect(learnerOfSubmission(firstSubmission)).toBe('default')
  })

  it('answers null for an id that does not exist rather than throwing', () => {
    expect(learnerOfSubmission(987654321)).toBeNull()
  })
})
