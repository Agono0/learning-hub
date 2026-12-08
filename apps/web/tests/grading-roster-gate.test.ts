/**
 * The grading gate is the course's teaching roster, not the install-level `courses.staff` capability.
 *
 * The route asked `courseActor(req, 'courses.staff')`, and `roleFor` derives `publisher` from that
 * same capability, so a co-teacher the course had put on its roster was refused the feedback it was
 * assigned to draft and release. `classroomStaff` reads the roster row and asks `can(role, power)`,
 * which is also what makes an assistant draft-only without a second check.
 *
 * The two learner actions (`request`, `read`) are checked against the submission's learner, not a
 * capability (#7803): the learner reaches their own, and a co-teacher on the course is refused it,
 * because the action belongs to the person the mark is about rather than to the course.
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

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-grading-roster-')), 'g.db')

let R: typeof import('@/server/handlers/curriculum/grading/route')
let courseId = 0
let submissionId = 0
let coTeacher: TestMember
let assistant: TestMember
let stranger: TestMember
let learner: TestMember
let learnerSubmissionId = 0
let key: RestrictedKey

const get = (who: TestMember) =>
  R.GET(who.request(`/api/curriculum/grading?submissionId=${submissionId}`))
const post = (who: TestMember, body: unknown) =>
  R.POST(who.request('/api/curriculum/grading', { method: 'POST', json: body }))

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
      checksum: 'e'.repeat(64),
      reference: 'NP12-QR34',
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
  assistant = await makeTestMember({ role: 'viewer' })
  addCourseTeacher({
    courseId,
    teacherId: assistant.actorId,
    teacherName: 'Assistant',
    role: 'assistant',
    actorId: owner.actorId,
  })
  stranger = await makeTestMember({ role: 'viewer' })
  learner = await makeTestMember({ role: 'viewer' })
  // A submission of the learner's own, so the two learner actions have work that is theirs and a
  // regrade request of their own to open.
  learnerSubmissionId = client
    .insert(db.submissions)
    .values({
      assignmentId,
      userId: learner.actorId,
      kind: 'text',
      text: 'my own notes',
      files: [],
      checksum: 'f'.repeat(64),
      reference: 'RS56-TV78',
      submittedAt: Date.now(),
      versionNo: 1,
    })
    .returning()
    .all()[0]!.id
  key = mintRestrictedKey(owner, { scopes: ['page:read'], origin: 'http://localhost:3000' })
  R = await import('@/server/handlers/curriculum/grading/route')
})

describe('a rostered co-teacher', () => {
  it('reads the feedback view of a submission in the course they teach', async () => {
    const res = await get(coTeacher)
    expect(res.status).toBe(200)
  })

  it('drafts feedback', async () => {
    const res = await post(coTeacher, {
      action: 'draft',
      submissionId,
      picks: [{ criterionId: 'c1', level: 'good', points: 3 }],
      notes: [],
      overallNote: 'steady work',
    })
    // Past the roster and past the power; what the repo says about a criterion it does not know is
    // the repo's answer.
    expect(res.status).not.toBe(403)
  })
})

describe('a rostered assistant', () => {
  it('drafts but cannot release', async () => {
    const draft = await post(assistant, {
      action: 'draft',
      submissionId,
      picks: [{ criterionId: 'c1', level: 'good', points: 3 }],
      notes: [],
      overallNote: 'drafted',
    })
    expect(draft.status).not.toBe(403)
    const release = await post(assistant, {
      action: 'release',
      submissionId,
      releasedBy: assistant.actorId,
    })
    expect(release.status).toBe(403)
    expect(((await release.json()) as { code?: string }).code).toBe('role_power')
  })
})

describe('a member who is not on the roster', () => {
  it('is refused the feedback view on the roster', async () => {
    const res = await get(stranger)
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('not_on_roster')
  })
})

describe('a key minted for another surface', () => {
  it('still cannot read the feedback view', async () => {
    const res = await R.GET(
      new Request(`http://localhost:3000/api/curriculum/grading?submissionId=${submissionId}`, {
        headers: key.headers,
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })
})

describe('the learner actions', () => {
  it('the learner requests a regrade of their own work and marks it read', async () => {
    const requested = await post(learner, {
      action: 'request',
      submissionId: learnerSubmissionId,
      note: 'please look again',
    })
    expect(requested.status).toBe(200)
    const read = await post(learner, { action: 'read', submissionId: learnerSubmissionId })
    expect(read.status).toBe(200)
  })

  it('a co-teacher of the course is refused the learner action on somebody else work', async () => {
    // Not symmetry: `request` and `read` belong to the person the mark is about. A co-teacher has
    // `draft`, `release` and `regrade` for the same submission and does not act as its learner.
    const res = await post(coTeacher, {
      action: 'request',
      submissionId,
      note: 'please look again',
    })
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('not_your_submission')
  })

  it('a stranger is refused the learner action on somebody else work', async () => {
    const res = await post(stranger, {
      action: 'read',
      submissionId: learnerSubmissionId,
    })
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('not_your_submission')
  })

  it('answers not_found for a submission that does not exist', async () => {
    const res = await post(learner, { action: 'request', submissionId: 987654321, note: 'hello' })
    expect(res.status).toBe(404)
  })
})
