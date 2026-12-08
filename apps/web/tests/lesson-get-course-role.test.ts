/**
 * GET /api/curriculum/lessons/:id answers only for a caller who is on that lesson's course.
 *
 * The route asks `content.read`, which every member seat holds and which is not course-scoped: it
 * says the caller may read content somewhere, never on which course. So the course decides, and the
 * two member cases below differ only in whether the course has them. This is also the route's member
 * door: before it, a member session was refused as an owner-only route (#5163).
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { courses, enrollments, getDb, lessons, tracks, units } from '@learning-hub/db'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-lesson-get-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const segment = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

let owner: TestOwner
let enrolled: TestMember
let outsider: TestMember
let lessonId = 0

const refusal = async (res: Response) => {
  const body = (await res.json()) as { code?: string }
  return { status: res.status, code: body.code }
}

const open = (who: TestOwner, id: number) =>
  who.request(`/api/curriculum/lessons/${id}`)

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  // `viewer` holds `content.read`, so both member seats hold the capability the route asks for and
  // nothing about the fixture is doing the refusing for us.
  enrolled = await makeTestMember({ origin: ORIGIN })
  outsider = await makeTestMember({ origin: ORIGIN })

  const db = getDb()
  const track = db.insert(tracks).values({ title: 'Art' }).returning().all()[0]!
  const course = db
    .insert(courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!
  const unit = db.insert(units).values({ courseId: course.id, title: 'Line' }).returning().all()[0]!
  lessonId = db.insert(lessons).values({ unitId: unit.id, title: 'A line' }).returning().all()[0]!.id
  db.insert(enrollments)
    .values({ courseId: course.id, userId: enrolled.actorId, state: 'active' })
    .run()
})

describe('GET /api/curriculum/lessons/:id', () => {
  it('answers the owner, who is staff on every course', async () => {
    const H = await import('@/server/handlers/curriculum/lessons/[id]/route')
    const res = await H.GET(open(owner, lessonId), segment(lessonId))
    expect(res.status).toBe(200)
  })

  it('answers an enrolled member seat', async () => {
    const H = await import('@/server/handlers/curriculum/lessons/[id]/route')
    const res = await H.GET(open(enrolled, lessonId), segment(lessonId))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { lesson: { id: number } }
    expect(body.lesson.id).toBe(lessonId)
  })

  it('refuses a member who is not on the course', async () => {
    const H = await import('@/server/handlers/curriculum/lessons/[id]/route')
    const res = await H.GET(open(outsider, lessonId), segment(lessonId))
    expect(await refusal(res)).toEqual({ status: 403, code: 'not_on_course' })
  })
})
