/**
 * The extensions gate is the course's teaching roster, not the install-level `courses.staff`
 * capability, and the two actions resolve to their course in different ways: a grant names the
 * assignment, a withdrawal names the extension.
 *
 * The route asked `courseActor(req, 'courses.staff')`, and `roleFor` derives `publisher` from that
 * same capability, so a co-teacher the course had put on its roster was refused the extensions on the
 * assignment it was assigned to teach. `classroomStaff` reads the roster row and asks
 * `can(role, 'grade')`.
 *
 * The key half of #2816 is kept and asserted: a key minted for another surface is still refused,
 * because `classroomStaff` holds a key to `courses.staff` before the roster is read.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-extensions-roster-')), 'e.db')

let R: typeof import('@/server/handlers/curriculum/extensions/route')
let courseId = 0
let assignmentId = 0
let coTeacher: TestMember
let stranger: TestMember
let key: RestrictedKey

const DAY = 24 * 60 * 60 * 1000

const get = (who: TestMember) =>
  R.GET(who.request(`/api/curriculum/extensions?assignmentId=${assignmentId}`))
const post = (who: TestMember, body: unknown) =>
  R.POST(who.request('/api/curriculum/extensions', { method: 'POST', json: body }))

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Arts' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!.id
  assignmentId = client
    .insert(db.assignments)
    .values({
      courseId,
      title: 'Sketch',
      dueAt: Date.now() + DAY,
      zone: 'Africa/Cairo',
      pointsMax: 20,
      state: 'published',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
    .returning()
    .all()[0]!.id
  const { makeTestOwner } = await import('./helpers/principal')
  const owner = await makeTestOwner()
  const { addCourseTeacher } = await import('@learning-hub/db/repos/course-teachers')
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
  R = await import('@/server/handlers/curriculum/extensions/route')
})

describe('a rostered co-teacher', () => {
  it('reads the extensions on the assignment they teach', async () => {
    const res = await get(coTeacher)
    expect(res.status).toBe(200)
    expect(((await res.json()) as { ok: boolean }).ok).toBe(true)
  })

  it('reaches the grant on that assignment', async () => {
    const res = await post(coTeacher, {
      action: 'grant',
      assignmentId,
      userId: 'u-learner-one',
      dueAt: Date.now() + 2 * DAY,
      reason: 'medical',
      grantedBy: coTeacher.actorId,
    })
    // Past the roster and past the power. Whether the extension is allowed by the course rules is the
    // repo's answer, and the point here is that it is not a refusal of the caller.
    expect(res.status).not.toBe(403)
  })
})

describe('a member who is not on the roster', () => {
  it('is refused the extensions on the roster', async () => {
    const res = await get(stranger)
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('not_on_roster')
  })
})

describe('a key minted for another surface', () => {
  it('still cannot read the extensions', async () => {
    const res = await R.GET(
      new Request(`http://localhost:3000/api/curriculum/extensions?assignmentId=${assignmentId}`, {
        headers: key.headers,
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })
})
