/**
 * GET /api/curriculum/courses/:id/outline/plan answers only for a caller who is on that course.
 *
 * The plan is laid out over one course's lessons, and the route asked only for `content.read`, which
 * every member seat holds and which is not course-scoped: it says the caller may read content
 * somewhere, never on which course. The two member cases below hold the same capability and differ
 * only in what the course says about them.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { courses, enrollments, getDb, lessons, tracks, units } from '@learning-hub/db'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-plan-get-')), 't.db')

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

const plan = (who: TestOwner, id: number) =>
  who.request(
    `/api/curriculum/courses/${id}/outline/plan?minutesPerWeek=120&start=2026-12-08`,
  )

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

describe('GET /api/curriculum/courses/:id/outline/plan', () => {
  it('answers the owner, who is staff on every course', async () => {
    const H = await import('@/server/handlers/curriculum/courses/[id]/outline/plan/route')
    const res = await H.GET(plan(owner, courseId), segment(courseId))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/calendar')
  })

  it('answers an enrolled member seat with that course plan', async () => {
    const H = await import('@/server/handlers/curriculum/courses/[id]/outline/plan/route')
    const res = await H.GET(plan(enrolled, courseId), segment(courseId))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-disposition')).toContain(`course-${courseId}-plan.ics`)
  })

  it('refuses a member who is not on the course', async () => {
    const H = await import('@/server/handlers/curriculum/courses/[id]/outline/plan/route')
    const res = await H.GET(plan(outsider, courseId), segment(courseId))
    expect(await refusal(res)).toEqual({ status: 403, code: 'not_on_course' })
  })
})
