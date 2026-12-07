/**
 * The gradebook gate is the course's teaching roster, not the install-level `courses.staff`
 * capability.
 *
 * The route asked `courseActor(req, 'courses.staff')`, and `roleFor` derives `publisher` from that
 * same capability, so a co-teacher the course had put on its roster was refused the gradebook it was
 * assigned to grade: the roster row is the only record that says otherwise, and the route never read
 * it. `classroomStaff` reads it, and the power each action needs comes from `can` in
 * `@learning-hub/core/teaching/roles`.
 *
 * The other half of #2816 is kept and asserted here: a key minted for another surface still cannot
 * read the gradebook, because `classroomStaff` holds a key to `courses.staff` even when the roster
 * would admit its owner.
 *
 * Every request goes through the real handler with a real session or a real key.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-gradebook-roster-')), 'g.db')

let R: typeof import('@/server/handlers/curriculum/gradebook/route')
let courseId = 0
let coTeacher: TestMember
let stranger: TestMember
let key: RestrictedKey

const path = () => `/api/curriculum/gradebook?courseId=${courseId}`
const get = (who: TestMember) => R.GET(who.request(path()))

const post = (who: TestMember, body: unknown) =>
  R.POST(who.request('/api/curriculum/gradebook', { method: 'POST', json: body }))

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Math' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Algebra' })
    .returning()
    .all()[0]!.id
  const { makeTestOwner } = await import('./helpers/principal')
  const owner = await makeTestOwner()
  const { addCourseTeacher } = await import('@learning-hub/db/repos/course-teachers')
  // `viewer` holds `content.read` and nothing staff-shaped, which is the seat a co-teacher actually
  // has: the roster row is what makes them a teacher of this course.
  coTeacher = await makeTestMember({ role: 'viewer' })
  addCourseTeacher({
    courseId,
    teacherId: coTeacher.actorId,
    teacherName: 'Co Teacher',
    role: 'co_teacher',
    actorId: owner.actorId,
  })
  stranger = await makeTestMember({ role: 'viewer' })
  key = mintRestrictedKey(owner, { scopes: ['page:read'], origin: 'http://localhost:3000' })
  R = await import('@/server/handlers/curriculum/gradebook/route')
})

describe('a rostered co-teacher', () => {
  it('reads the gradebook of the course they teach', async () => {
    const res = await get(coTeacher)
    expect(res.status).toBe(200)
    expect(((await res.json()) as { ok: boolean }).ok).toBe(true)
  })

  it('places one item, which is grading work', async () => {
    const res = await post(coTeacher, {
      action: 'item',
      courseId,
      assignmentId: 987654321,
      actorId: coTeacher.actorId,
    })
    // Past the door and past the power; an assignment that does not exist is the repo's answer.
    expect(res.status).not.toBe(403)
  })

  it('is refused the actions that reshape the gradebook for everyone', async () => {
    const res = await post(coTeacher, {
      action: 'categories',
      courseId,
      categories: [{ label: 'Quizzes', weight: 50 }],
      actorId: coTeacher.actorId,
    })
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('role_power')
  })
})

describe('a member who is not on the roster', () => {
  it('is refused the gradebook on the roster', async () => {
    const res = await get(stranger)
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('not_on_roster')
  })
})

describe('a key minted for another surface', () => {
  it('still cannot read the gradebook (#2816)', async () => {
    const res = await R.GET(
      new Request(`http://localhost:3000/api/curriculum/gradebook?courseId=${courseId}`, {
        headers: key.headers,
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })
})
