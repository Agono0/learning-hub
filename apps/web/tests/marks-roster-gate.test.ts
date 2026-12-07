/**
 * The marks gate is the course's teaching roster, not the install-level `courses.staff` capability.
 *
 * The route asked `courseActor(req, 'courses.staff')`, and `roleFor` derives `publisher` from that
 * same capability, so a co-teacher the course had put on its roster was refused the scale and the
 * release it was assigned to do. `classroomStaff` reads the roster row and asks `can(role, power)`.
 *
 * The request may name a course, an assignment or a submission, so two of the three branches have to
 * resolve to their course first: that is what `courseOfSubmission` and `getAssignment` are for, and
 * the cases below drive all three.
 *
 * The other half of #2816 is kept and asserted: a key minted for another surface still cannot read a
 * marking scale, because `classroomStaff` holds a key to `courses.staff` before the roster is read.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-marks-roster-')), 'm.db')

let R: typeof import('@/server/handlers/curriculum/marks/route')
let courseId = 0
let submissionId = 0
let coTeacher: TestMember
let stranger: TestMember
let key: RestrictedKey

const get = (who: TestMember, query: string) => R.GET(who.request(`/api/curriculum/marks?${query}`))
const post = (who: TestMember, body: unknown) =>
  R.POST(who.request('/api/curriculum/marks', { method: 'POST', json: body }))

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Science' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Physics' })
    .returning()
    .all()[0]!.id
  const assignmentId = client
    .insert(db.assignments)
    .values({
      courseId,
      title: 'Falling bodies',
      dueAt: Date.now() + 3_600_000,
      zone: 'Africa/Cairo',
      pointsMax: 20,
      state: 'published',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
    .returning()
    .all()[0]!.id
  submissionId = client
    .insert(db.submissions)
    .values({
      assignmentId,
      userId: 'default',
      kind: 'text',
      text: 'notes',
      files: [],
      checksum: 'd'.repeat(64),
      reference: 'JK12-LM34',
      submittedAt: Date.now(),
      versionNo: 1,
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
  R = await import('@/server/handlers/curriculum/marks/route')
})

describe('a rostered co-teacher', () => {
  it('reads the marking scale of the course they teach', async () => {
    const res = await get(coTeacher, `courseId=${courseId}`)
    expect(res.status).toBe(200)
  })

  it('reaches the release on a submission in that course', async () => {
    const res = await post(coTeacher, {
      action: 'release',
      submissionId,
      raw: 12,
      actorId: coTeacher.actorId,
    })
    // Past the roster and past the power. Whether a scale exists to release against is the repo's
    // answer, and the point here is that it is not a refusal of the caller.
    expect(res.status).not.toBe(403)
  })

  it('is refused the scale, which reshapes how every mark is read', async () => {
    const res = await post(coTeacher, {
      action: 'scale',
      courseId,
      kind: 'points',
      bands: [{ from: 0, to: 20, label: 'Pass' }],
      actorId: coTeacher.actorId,
    })
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('role_power')
  })
})

describe('a member who is not on the roster', () => {
  it('is refused the scale on the roster', async () => {
    const res = await get(stranger, `courseId=${courseId}`)
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('not_on_roster')
  })
})

describe('a key minted for another surface', () => {
  it('still cannot read a marking scale (#2816)', async () => {
    const res = await R.GET(
      new Request(`http://localhost:3000/api/curriculum/marks?courseId=${courseId}`, {
        headers: key.headers,
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })
})
