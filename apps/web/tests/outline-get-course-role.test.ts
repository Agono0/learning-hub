/**
 * GET /api/curriculum/courses/:id/outline answers only for a caller who is on that course.
 *
 * The route asked for `content.read`, which every member seat holds and which is not course-scoped:
 * it says the caller may read content somewhere, never on which course. The syllabus is that
 * course's content, so the course in the path decides. The two member cases below hold the same
 * capability and differ only in what the course says about them.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { courses, enrollments, getDb, lessons, tracks, units } from '@learning-hub/db'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-outline-get-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const segment = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

let owner: TestOwner
let enrolled: TestMember
let outsider: TestMember
let courseId = 0

const refusal = async (res: Response) => {
  const body = (await res.json()) as { code?: string }
  return { status: res.status, code: body.code }
}

const open = (who: TestOwner, id: number) =>
  who.request(`/api/curriculum/courses/${id}/outline`)

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  enrolled = await makeTestMember({ origin: ORIGIN })
  outsider = await makeTestMember({ origin: ORIGIN })

  const db = getDb()
  const track = db.insert(tracks).values({ title: 'Art' }).returning().all()[0]!
  const course = db
    .insert(courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!
  courseId = course.id
  const unit = db.insert(units).values({ courseId, title: 'Line' }).returning().all()[0]!
  db.insert(lessons).values({ unitId: unit.id, title: 'A line', estMinutes: 30 }).run()
  db.insert(enrollments).values({ courseId, userId: enrolled.actorId, state: 'active' }).run()
})

describe('GET /api/curriculum/courses/:id/outline', () => {
  it('answers the owner, who is staff on every course', async () => {
    const H = await import('@/server/handlers/curriculum/courses/[id]/outline/route')
    const res = await H.GET(open(owner, courseId), segment(courseId))
    expect(res.status).toBe(200)
  })

  it('answers an enrolled member seat with that course syllabus', async () => {
    const H = await import('@/server/handlers/curriculum/courses/[id]/outline/route')
    const res = await H.GET(open(enrolled, courseId), segment(courseId))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { outline: { title: string } }
    expect(body.outline.title).toBe('Drawing')
  })

  it('refuses a member who is not on the course', async () => {
    const H = await import('@/server/handlers/curriculum/courses/[id]/outline/route')
    const res = await H.GET(open(outsider, courseId), segment(courseId))
    expect(await refusal(res)).toEqual({ status: 403, code: 'not_on_course' })
  })
})
