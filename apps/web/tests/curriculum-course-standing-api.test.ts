/**
 * A course id out of a body or a query string is not the caller's to name (#6433).
 *
 * `courseActor` settles who is calling and what they may do somewhere, not which course they may do
 * it on, so the routes in this family that took a course id and handed it to a repo answered for any
 * course on the install. `requireCourseStanding` is the same rule the discussion family already
 * applies (`discussionViewer` + `inCourse`): the caller has to stand on the course, and the course
 * has to belong to the caller's workspace or to the install.
 *
 * Three courses, and the same member against all three:
 *
 * - `enrolled`: the member has an active enrolment, so every read answers 200. The control.
 * - `stranger`: no workspace, no roster row, no enrolment, so the answer is 403 `not_on_course`.
 * - `foreign`: a named workspace that is not the member's, so the answer is 403
 *   `course_not_in_workspace` before any enrolment is considered.
 *
 * The owner holds `*`, so its own reads are not the interesting half; its write to the foreign
 * course is, because a write is what a missing scope corrupts. Its write to the install course is
 * the control.
 *
 * Written and not run: this lane may read and edit the tree but may not execute it.
 * `npx vitest run apps/web/tests/curriculum-course-standing-api.test.ts` is the command that would
 * prove it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-course-standing-')), 'r.db')

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

const get = async (path: string, handler: Handler, member: { request: (p: string) => Request }) =>
  handler(member.request(path))

let passMark: typeof import('../src/server/handlers/curriculum/pass-mark/route')
let teaching: typeof import('../src/server/handlers/curriculum/teaching/route')
let announcements: typeof import('../src/server/handlers/curriculum/announcements/route')
let audits: typeof import('../src/server/handlers/curriculum/completion-audits/route')
let assignments: typeof import('../src/server/handlers/curriculum/assignments/route')
let certificates: typeof import('../src/server/handlers/curriculum/certificate-lifecycle/route')

let member: import('./helpers/member-session').TestMember
let owner: import('./helpers/principal').TestOwner
let enrolled = 0
let stranger = 0
let foreign = 0

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const { makeTestOwner } = await import('./helpers/principal')
  const { makeTestMember } = await import('./helpers/member-session')
  const { seatWorkspace } = await import('./helpers/workspace-fixture')
  owner = await makeTestOwner()
  member = await makeTestMember({ role: 'viewer' })
  seatWorkspace('ws-somebody-else')

  const db = dbm.getDb()
  const track = db.insert(dbm.tracks).values({ title: 'Art' }).returning().all()[0]!
  const course = (title: string, workspaceId: string | null) =>
    db
      .insert(dbm.courses)
      .values({ trackId: track.id, title, workspaceId })
      .returning()
      .all()[0]!.id
  enrolled = course('Enrolled', null)
  stranger = course('Stranger', null)
  foreign = course('Foreign', 'ws-somebody-else')
  db.insert(dbm.enrollments)
    .values({ courseId: enrolled, userId: member.actorId, state: 'active' })
    .run()

  passMark = await import('../src/server/handlers/curriculum/pass-mark/route')
  teaching = await import('../src/server/handlers/curriculum/teaching/route')
  announcements = await import('../src/server/handlers/curriculum/announcements/route')
  audits = await import('../src/server/handlers/curriculum/completion-audits/route')
  assignments = await import('../src/server/handlers/curriculum/assignments/route')
  certificates = await import('../src/server/handlers/curriculum/certificate-lifecycle/route')
})

const READS: [string, () => Handler][] = [
  ['pass-mark', () => passMark.GET],
  ['teaching', () => teaching.GET],
  ['announcements', () => announcements.GET],
  ['completion-audits', () => audits.GET],
  ['assignments', () => assignments.GET],
  ['certificate-lifecycle', () => certificates.GET],
]

describe('a curriculum read answers only for a course the caller stands on', () => {
  for (const [name, handler] of READS) {
    it(`${name}: the caller's own course answers`, async () => {
      const res = await get(`/api/curriculum/${name}?courseId=${enrolled}`, handler(), member)
      expect(res.status).toBe(200)
    })

    it(`${name}: another course is refused by standing`, async () => {
      const res = await get(`/api/curriculum/${name}?courseId=${stranger}`, handler(), member)
      expect(res.status).toBe(403)
      const body = (await res.json()) as { code?: string }
      expect(body.code).toBe('not_on_course')
    })

    it(`${name}: another workspace's course is refused by workspace`, async () => {
      const res = await get(`/api/curriculum/${name}?courseId=${foreign}`, handler(), member)
      expect(res.status).toBe(403)
      const body = (await res.json()) as { code?: string }
      expect(body.code).toBe('course_not_in_workspace')
    })
  }
})

describe('a curriculum write answers only for a course the caller stands on', () => {
  const post = (path: string, body: unknown) =>
    owner.request(path, { method: 'POST', json: body })

  it('sets the pass mark on an install course, and refuses another workspace\u2019s course', async () => {
    const ok = await passMark.POST(
      post('/api/curriculum/pass-mark', { courseId: stranger, percent: 60 }),
    )
    expect(ok.status).toBe(200)
    const refused = await passMark.POST(
      post('/api/curriculum/pass-mark', { courseId: foreign, percent: 60 }),
    )
    expect(refused.status).toBe(403)
    expect(((await refused.json()) as { code?: string }).code).toBe('course_not_in_workspace')
  })

  it('posts an announcement to an install course, and refuses another workspace\u2019s course', async () => {
    const body = (courseId: number) => ({
      action: 'post',
      courseId,
      title: 'Week one',
      body: 'Read the first chapter.',
      important: false,
    })
    const ok = await announcements.POST(
      post('/api/curriculum/announcements', body(stranger)),
    )
    expect(ok.status).toBe(200)
    const refused = await announcements.POST(post('/api/curriculum/announcements', body(foreign)))
    expect(refused.status).toBe(403)
    expect(((await refused.json()) as { code?: string }).code).toBe('course_not_in_workspace')
  })

  it('resolves the course of an action that names only an assignment', async () => {
    const { createAssignment } = await import('@learning-hub/db/repos/assignments')
    const made = createAssignment(
      { courseId: foreign, title: 'Foreign task', submissionKind: 'text', state: 'draft' },
      Date.now(),
    )
    expect(made.ok).toBe(true)
    const res = await assignments.POST(
      post('/api/curriculum/assignments', {
        action: 'publish',
        id: made.ok ? made.id : 0,
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('course_not_in_workspace')
  })
})
