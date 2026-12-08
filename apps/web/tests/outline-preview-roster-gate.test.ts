/**
 * The outline preview answers the course's teaching roster, not a capability
 *
 * The route asked `content.read` with no member door, so a member session was refused as an
 * owner-only route before the capability was read at all (#5163), and a rostered co-teacher was
 * refused the course they teach. Who may do it is the course's teaching roster, through
 * `classroomStaff` - the predicate the other course-scoped staff routes already use - so there is one
 * answer to "who teaches this course" rather than a second one written for this route.
 *
 * The learner case is what keeps it a staff route: a seat enrolled on the course is refused, because
 * being on a course is not the same as teaching it.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestMember, type TestMember } from './helpers/member-session'
import type { TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-preview-')), 't.db')

let owner: TestOwner
let coTeacher: TestMember
let learner: TestMember
let stranger: TestMember
let courseId = 0

const ctx = () => ({ params: Promise.resolve({ id: String(courseId) }) })

const refusal = async (res: Response) => {
  const body = (await res.json()) as { code?: string }
  return { status: res.status, code: body.code }
}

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
  // `viewer` holds `content.read` and nothing staff-shaped: the roster row is what makes this seat a
  // teacher of this course, which is exactly what the route now reads.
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

describe('POST /api/curriculum/courses/:id/outline/preview', () => {
  const call = (who: TestOwner) => import('@/server/handlers/curriculum/courses/[id]/outline/preview/route').then((H) =>
      H.POST(
        who.request(`/api/curriculum/courses/${courseId}/outline/preview`, {
          method: 'POST',
          json: { markdown: '# Sets' },
        }),
        ctx(),
      ),
    )

  it('answers the owner', async () => {
    expect((await call(owner)).status).toBe(200)
  })

  it('answers a rostered co-teacher', async () => {
    expect((await call(coTeacher)).status).toBe(200)
  })

  it('refuses a learner who is on the course', async () => {
    expect(await refusal(await call(learner))).toEqual({ status: 403, code: 'not_on_roster' })
  })

  it('refuses a member who is not on the course at all', async () => {
    expect(await refusal(await call(stranger))).toEqual({ status: 403, code: 'not_on_roster' })
  })
})
