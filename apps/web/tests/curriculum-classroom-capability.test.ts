/**
 * A classroom route asks a key for the course-staff capability (#2816).
 *
 * `classroomStaff` decides who may look at a course's cohort: a person on the teaching roster, or
 * course staff with no roster row. The roster names a *person*, and a key is a narrower credential
 * held by that person, so a `page:read` key minted by a rostered teacher passed the roster branch
 * and read the whole cohort - the gradebook CSV for every learner, the classroom overview - with
 * none of its scopes read. A session keeps the roster path, which is what lets a co-teacher who is
 * not course staff open their own course.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-classroom-key-')), 'test.db')

const ORIGIN = 'http://localhost'

let owner: TestOwner
let key: RestrictedKey
let courseId = 0
let gradebook: typeof import('@/server/handlers/curriculum/classroom/gradebook-csv/route')
let overview: typeof import('@/server/handlers/curriculum/classroom/overview/route')

const asKey = (path: string) => new Request(new URL(path, ORIGIN), { method: 'GET', headers: key.headers })

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  key = mintRestrictedKey(owner, { scopes: ['page:read'], origin: ORIGIN })
  const s = await import('@learning-hub/db')
  const db = s.getDb()
  db.delete(s.courseTeachers).run()
  db.delete(s.submissions).run()
  db.delete(s.assignments).run()
  db.delete(s.courses).run()
  db.delete(s.tracks).run()
  const track = db.insert(s.tracks).values({ title: 'Art' }).returning({ id: s.tracks.id }).all()[0]!
  courseId = db
    .insert(s.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning({ id: s.courses.id })
    .all()[0]!.id
  const assignmentId = db
    .insert(s.assignments)
    .values({
      courseId,
      title: 'Sketch',
      dueAt: Date.now() + 3_600_000,
      zone: 'Africa/Cairo',
      pointsMax: 20,
      state: 'published',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
    .returning({ id: s.assignments.id })
    .all()[0]!.id
  db.insert(s.submissions)
    .values({
      assignmentId,
      userId: 'learner-2',
      kind: 'text',
      text: 'notes by another person',
      files: [],
      checksum: 'c'.repeat(64),
      reference: 'EF56-GH78',
      submittedAt: Date.now(),
      versionNo: 1,
    })
    .run()
  // The owner is the course's rostered owner, which is the branch that let the key through.
  s.addCourseTeacher({
    courseId,
    teacherId: owner.actorId,
    teacherName: 'Owner',
    role: 'owner',
    actorId: owner.actorId,
  })
  gradebook = await import('@/server/handlers/curriculum/classroom/gradebook-csv/route')
  overview = await import('@/server/handlers/curriculum/classroom/overview/route')
})

describe('a page:read key held by the course owner', () => {
  it('cannot export the cohort gradebook', async () => {
    const res = await gradebook.GET(asKey(`/api/curriculum/classroom/gradebook-csv?courseId=${courseId}`))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })

  it('cannot read the classroom overview', async () => {
    const res = await overview.GET(asKey(`/api/curriculum/classroom/overview?courseId=${courseId}`))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })
})

describe('the owner session on the same roster row', () => {
  it('still exports the cohort gradebook', async () => {
    const res = await gradebook.GET(
      owner.request(`/api/curriculum/classroom/gradebook-csv?courseId=${courseId}`, { method: 'GET' }),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/csv')
  })

  it('still reads the classroom overview', async () => {
    const res = await overview.GET(
      owner.request(`/api/curriculum/classroom/overview?courseId=${courseId}`, { method: 'GET' }),
    )
    expect(res.status).toBe(200)
  })
})
