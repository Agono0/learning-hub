/**
 * `courseOfExtension`: the course an extension belongs to, which a route needs before it can ask that
 * course's teaching roster when the request names only an extension id.
 *
 * The three cases a route can get wrong: the extension's own course, an extension on a different
 * course (it must answer that course, never the one the caller happens to be looking at), and an id
 * that does not exist (null, not a throw, so the caller answers the same 404 the repo would).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-course-of-extension-')), 'r.db')

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let courseOfExtension: typeof import('../src/repos/extensions').courseOfExtension
let firstCourse = 0
let firstAssignment = 0
let firstExtension = 0
let secondCourse = 0
let secondAssignment = 0
let secondExtension = 0

beforeAll(async () => {
  const mod = await import('../src/index')
  db = mod.getDb()
  schema = await import('../src/schema')
  courseOfExtension = (await import('../src/repos/extensions')).courseOfExtension
  db.delete(schema.extensions).run()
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
  const extension = (assignmentId: number) =>
    db
      .insert(schema.extensions)
      .values({
        assignmentId,
        userId: 'default',
        newDueAt: Date.now() + 7_200_000,
        grantedBy: 'default',
        createdAt: Date.now(),
      })
      .returning({ id: schema.extensions.id })
      .all()[0]!.id

  firstCourse = course('Physics')
  firstAssignment = assignment(firstCourse, 'Falling bodies')
  firstExtension = extension(firstAssignment)
  secondCourse = course('Chemistry')
  secondAssignment = assignment(secondCourse, 'Titration')
  secondExtension = extension(secondAssignment)
})

describe('courseOfExtension', () => {
  it('resolves an extension to its own course and assignment', () => {
    expect(courseOfExtension(firstExtension)).toEqual({
      courseId: firstCourse,
      assignmentId: firstAssignment,
    })
  })

  it('answers the other course for an extension that belongs to it', () => {
    expect(courseOfExtension(secondExtension)).toEqual({
      courseId: secondCourse,
      assignmentId: secondAssignment,
    })
    expect(courseOfExtension(secondExtension)?.courseId).not.toBe(firstCourse)
  })

  it('answers null for an id that does not exist rather than throwing', () => {
    expect(courseOfExtension(987654321)).toBeNull()
  })
})
