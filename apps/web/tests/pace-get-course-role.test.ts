/**
 * GET /api/curriculum/pace?courseId= answers only for a caller who is on that course.
 *
 * The pace is computed over one course's lessons against its exam dates, and the route asked only
 * for `content.read`, which every member seat holds and which is not course-scoped: it says the
 * caller may read content somewhere, never on which course. The two member cases below hold the same
 * capability and differ only in what the course says about them.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { courses, enrollments, examDates, getDb, lessons, tracks, units } from '@learning-hub/db'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pace-get-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const TODAY = '2026-12-08'

let owner: TestOwner
let enrolled: TestMember
let outsider: TestMember
let courseId = 0

const refusal = async (res: Response) => {
  const body = (await res.json()) as { code?: string }
  return { status: res.status, code: body.code }
}

const pace = (who: TestOwner, id: number) =>
  who.request(`/api/curriculum/pace?courseId=${id}&today=${TODAY}`)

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
  db.insert(lessons)
    .values({ unitId: unit.id, title: 'A line', estMinutes: 30 })
    .run()
  db.insert(examDates).values({ courseId, title: 'Final', date: '2026-12-20' }).run()
  db.insert(enrollments).values({ courseId, userId: enrolled.actorId, state: 'active' }).run()
})

describe('GET /api/curriculum/pace', () => {
  it('answers the owner, who is staff on every course', async () => {
    const H = await import('@/server/handlers/curriculum/pace/route')
    const res = await H.GET(pace(owner, courseId))
    expect(res.status).toBe(200)
  })

  it('answers an enrolled member seat with the course pace', async () => {
    const H = await import('@/server/handlers/curriculum/pace/route')
    const res = await H.GET(pace(enrolled, courseId))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { exam: { date: string } | null; lessonCount: number }
    expect(body.exam?.date).toBe('2026-12-20')
    expect(body.lessonCount).toBe(1)
  })

  it('refuses a member who is not on the course', async () => {
    const H = await import('@/server/handlers/curriculum/pace/route')
    const res = await H.GET(pace(outsider, courseId))
    expect(await refusal(res)).toEqual({ status: 403, code: 'not_on_course' })
  })
})
