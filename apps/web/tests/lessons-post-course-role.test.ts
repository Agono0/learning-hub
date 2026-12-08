/**
 * POST /api/curriculum/lessons/:id authorizes on the course's own role, not on a capability.
 *
 * `study.state` used to be the gate, and no member role holds it, so an ordinary learner seat could
 * not start a lesson at all: the route admitted a custom role and refused everyone else. With the
 * capability gone the course's answer is the whole authorization, and the cases below differ only in
 * that answer. Two cases keep the route what it is: a key is refused before the body is read, so a
 * key can never act as its owner here, and a principal that holds the staff capability but nothing on
 * this course is refused, because the write asks the course rather than the capability.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Principal } from '@learning-hub/core/auth'
import { courses, enrollments, getDb, lessons, tracks, units } from '@learning-hub/db'
import { courseRoleForWrite } from '@/server/classroom'
import { COURSE_STAFF_CAPABILITY } from '@/server/curriculum-identity'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-lesson-post-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const segment = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

let owner: TestOwner
let enrolled: TestMember
let outsider: TestMember
let key: RestrictedKey
let courseId = 0
let lessonId = 0

const refusal = async (res: Response) => {
  const body = (await res.json()) as { code?: string }
  return { status: res.status, code: body.code }
}

/** `start` is the smallest action the player takes; it writes the lesson's progress row. */
const start = (who: TestOwner, id: number) =>
  who.request(`/api/curriculum/lessons/${id}`, { method: 'POST', json: { action: 'start' } })

const startWithKey = (id: number) =>
  new Request(`${ORIGIN}/api/curriculum/lessons/${id}`, {
    method: 'POST',
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'start' }),
  })

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  // Ordinary `viewer` seats: the route no longer asks a capability, so nothing about the fixture is
  // doing the refusing and the only difference between the second and third case is the enrolment.
  enrolled = await makeTestMember({ origin: ORIGIN })
  outsider = await makeTestMember({ origin: ORIGIN })
  key = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })

  const db = getDb()
  const track = db.insert(tracks).values({ title: 'Art' }).returning().all()[0]!
  const course = db
    .insert(courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!
  courseId = course.id
  const unit = db.insert(units).values({ courseId: course.id, title: 'Line' }).returning().all()[0]!
  lessonId = db.insert(lessons).values({ unitId: unit.id, title: 'A line' }).returning().all()[0]!.id
  db.insert(enrollments)
    .values({ courseId: course.id, userId: enrolled.actorId, state: 'active' })
    .run()
})

describe('POST /api/curriculum/lessons/:id', () => {
  it('lets the owner record progress', async () => {
    const H = await import('@/server/handlers/curriculum/lessons/[id]/route')
    const res = await H.POST(start(owner, lessonId), segment(lessonId))
    expect(res.status).toBe(200)
  })

  it('lets an enrolled member seat record progress', async () => {
    const H = await import('@/server/handlers/curriculum/lessons/[id]/route')
    const res = await H.POST(start(enrolled, lessonId), segment(lessonId))
    expect(res.status).toBe(200)
  })

  it('refuses a member who is not on the course', async () => {
    const H = await import('@/server/handlers/curriculum/lessons/[id]/route')
    const res = await H.POST(start(outsider, lessonId), segment(lessonId))
    expect(await refusal(res)).toEqual({ status: 403, code: 'not_on_course' })
  })

  it('refuses an API key, whatever its scopes', async () => {
    const H = await import('@/server/handlers/curriculum/lessons/[id]/route')
    const res = await H.POST(startWithKey(lessonId), segment(lessonId))
    expect(await refusal(res)).toEqual({ status: 403, code: 'session_required' })
  })

  it('does not read a staff capability as a seat on the course', () => {
    // The write resolves the role from the course, not from the capability. No scope grants the
    // staff capability to a key and no built-in role holds it, so the principal is built here and
    // handed to the resolver the handler calls: a holder with nothing on this course is refused.
    const staffOnly: Principal = {
      actorId: outsider.actorId,
      workspaceId: outsider.workspaceId,
      capabilities: [COURSE_STAFF_CAPABILITY],
      isOwner: false,
      via: 'session',
    }
    let caught: unknown
    try {
      courseRoleForWrite({ principal: staffOnly, actorId: outsider.actorId }, courseId)
    } catch (err) {
      caught = err
    }
    expect((caught as { status?: number; code?: string } | undefined)?.status).toBe(403)
    expect((caught as { code?: string } | undefined)?.code).toBe('not_on_course')
  })
})
