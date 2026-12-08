/**
 * The improve prompt answers the course's teaching roster; the new-course prompt answers any member.
 *
 * POST asked `content.read` with no member door, so a member session was refused as an owner-only
 * route before the capability was read at all (#5163), and a rostered co-teacher was refused the
 * course they teach. The body names one course, so that course's roster decides, through
 * `classroomStaff` - the predicate the other course-scoped staff routes already use.
 *
 * GET is the other half and is deliberately different: it builds a prompt string from its own query
 * parameters through a template builder that touches no database, so it reads no rows and has nothing
 * to scope. Its door is open for any member, and the last case says so out loud rather than leaving
 * the asymmetry unexplained.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestMember, type TestMember } from './helpers/member-session'
import type { TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-prompt-')), 't.db')

let owner: TestOwner
let coTeacher: TestMember
let learner: TestMember
let stranger: TestMember
let courseId = 0

const refusal = async (res: Response) => {
  const body = (await res.json()) as { code?: string }
  return { status: res.status, code: body.code }
}

const improve = (who: TestOwner) =>
  import('@/server/handlers/curriculum/prompt/route').then((H) =>
    H.POST(
      who.request('/api/curriculum/prompt', {
        method: 'POST',
        json: { courseId, request: 'add a lesson on empty sets' },
      }),
    ),
  )

const newCourse = (who: TestOwner) =>
  import('@/server/handlers/curriculum/prompt/route').then((H) =>
    H.GET(who.request('/api/curriculum/prompt?topic=algebra')),
  )

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Math' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Algebra', slug: 'algebra' })
    .returning()
    .all()[0]!.id
  const unit = client.insert(db.units).values({ courseId, title: 'Sets' }).returning().all()[0]!
  client.insert(db.lessons).values({ unitId: unit.id, title: 'A set' }).run()

  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  const { addCourseTeacher } = await import('@learning-hub/db/repos/course-teachers')
  coTeacher = await makeTestMember({ role: 'viewer' })
  addCourseTeacher({
    courseId,
    teacherId: coTeacher.actorId,
    teacherName: 'Co Teacher',
    role: 'co_teacher',
    actorId: owner.actorId,
  })
  learner = await makeTestMember({ role: 'viewer' })
  client.insert(db.enrollments).values({ courseId, userId: learner.actorId, state: 'active' }).run()
  stranger = await makeTestMember({ role: 'viewer' })
})

describe('POST /api/curriculum/prompt', () => {
  it('answers the owner', async () => {
    expect((await improve(owner)).status).toBe(200)
  })

  it('answers a rostered co-teacher', async () => {
    expect((await improve(coTeacher)).status).toBe(200)
  })

  it('refuses a learner who is on the course', async () => {
    expect(await refusal(await improve(learner))).toEqual({ status: 403, code: 'not_on_roster' })
  })

  it('refuses a member who is not on the course at all', async () => {
    expect(await refusal(await improve(stranger))).toEqual({ status: 403, code: 'not_on_roster' })
  })
})

describe('GET /api/curriculum/prompt', () => {
  it('answers a member, because it reads no rows', async () => {
    expect((await newCourse(stranger)).status).toBe(200)
  })
})
