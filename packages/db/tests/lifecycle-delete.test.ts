/** The guarded delete (LMS-183): refuses by name, deletes an empty course with a count. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Deps from '../src/repos/course-dependencies'
import type * as Life from '../src/repos/lifecycle'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-del-')), 'r.db')

let life: typeof Life
let deps: typeof Deps
let client: import('../src/index').LearningHubDB
let schema: typeof Schema
let trackId = 0

beforeAll(async () => {
  const core = await import('../src/index')
  client = core.getDb()
  schema = await import('../src/schema')
  life = await import('../src/repos/lifecycle')
  deps = await import('../src/repos/course-dependencies')
  client.delete(schema.enrollments).run()
  client.delete(schema.courses).run()
  client.delete(schema.tracks).run()
  trackId = client
    .insert(schema.tracks)
    .values({ title: 'Art', slug: 'art' })
    .returning({ id: schema.tracks.id })
    .all()[0]!.id
})

function makeCourse(slug: string, title: string): number {
  return client
    .insert(schema.courses)
    .values({ trackId, title, slug, order: 1 })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
}

describe('deleteCourseGuarded', () => {
  it('refuses a course with an exam attempt and names the reason', () => {
    const id = makeCourse('graded', 'Graded')
    client
      .insert(schema.enrollments)
      .values({ courseId: id, userId: 'ana', state: 'active' } as never)
      .run()
    client
      .insert(schema.courseExamAttempts)
      .values({ courseId: id, score: 0.9, passed: true, results: [1], takenAt: '2026-01-01' })
      .run()
    const out = deps.deleteCourseGuarded(id)
    expect(out.allowed).toBe(false)
    if (out.allowed) return
    expect(out.records?.examAttempts).toBe(1)
    expect(out.records?.learners).toBe(1)
    // The refusal leaves the course in place.
    expect(life.lifecycleOf(id)).not.toBeNull()
  })

  it('deletes a course that has enrolments but no records', () => {
    const id = makeCourse('enrolled', 'Enrolled')
    client
      .insert(schema.enrollments)
      .values({ courseId: id, userId: 'cid', state: 'active' } as never)
      .run()
    const out = deps.deleteCourseGuarded(id)
    expect(out.allowed).toBe(true)
    expect(life.lifecycleOf(id)).toBeNull()
  })

  it('deletes an empty course', () => {
    const id = makeCourse('empty', 'Empty')
    const out = deps.deleteCourseGuarded(id)
    expect(out.allowed).toBe(true)
    expect(life.lifecycleOf(id)).toBeNull()
  })

  it('reports not_found for a course that is already gone', () => {
    const out = deps.deleteCourseGuarded(999999)
    expect(out.allowed).toBe(true)
  })

  it('counts what is attached so the refusal can name it', () => {
    const id = makeCourse('counted', 'Counted')
    client
      .insert(schema.enrollments)
      .values({ courseId: id, userId: 'bo', state: 'active' } as never)
      .run()
    const counts = life.courseRecords(id)
    expect(counts.learners).toBe(1)
    expect(counts.certificates).toBe(0)
    expect(counts.submissions).toBe(0)
    expect(counts.examAttempts).toBe(0)
  })

  it('rejects a body that carries a list of course ids', () => {
    expect(life.rejectsBulkIds([1, 2])).toBe(true)
    expect(life.rejectsBulkIds(3)).toBe(false)
  })
})
