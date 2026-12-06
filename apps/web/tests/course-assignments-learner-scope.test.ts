/**
 * The assignments route as a learner reaches it: published work of a course they are enrolled in,
 * and a refusal for a course they are not. The staff desk keeps its drafts on a different query.
 *
 * Every request here goes through the real handler with a real credential: the staff side uses the
 * paired owner's session, the learner side a real API key whose scopes carry no `coursesStaff`, so
 * `hasCapability` decides the role and nothing in the request can claim one.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scope-')), 'scope.db')

let A: typeof import('../src/server/handlers/curriculum/assignments/route')
let S: typeof import('../src/server/handlers/curriculum/submissions/route')
let staff: TestOwner
let learnerHeaders: Record<string, string>
/** The course the learner is enrolled in, and one they are not. */
let enrolled = 0
let other = 0
let draftInEnrolled = 0
let publishedInEnrolled = 0
let publishedInOther = 0

const DUE = Date.UTC(2026, 11, 20, 17, 0)

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  staff = await makeTestOwner()
  learnerHeaders = mintRestrictedKey(staff).headers
  const d = db.getDb()
  const track = d
    .insert(db.tracks)
    .values({ title: 'Scope' })
    .returning({ id: db.tracks.id })
    .all()[0]!
  const mkCourse = (title: string) =>
    d
      .insert(db.courses)
      .values({ trackId: track.id, title, publishedAt: Date.now() })
      .returning({ id: db.courses.id })
      .all()[0]!.id
  enrolled = mkCourse('Enrolled course')
  other = mkCourse('Somebody else course')
  A = await import('../src/server/handlers/curriculum/assignments/route')
  S = await import('../src/server/handlers/curriculum/submissions/route')
  const mkAssignment = async (courseId: number, title: string, publish: boolean) => {
    const res = await A.POST(
      staff.request('/api/curriculum/assignments', {
        method: 'POST',
        json: {
          action: 'create',
          courseId,
          title,
          publish,
          dueAt: DUE,
          zone: 'Africa/Cairo',
          pointsMax: 10,
        },
      }),
    )
    expect(res.status).toBe(200)
    return ((await res.json()) as { id: number }).id
  }
  draftInEnrolled = await mkAssignment(enrolled, 'Draft in my course', false)
  publishedInEnrolled = await mkAssignment(enrolled, 'Published in my course', true)
  publishedInOther = await mkAssignment(other, 'Published in another course', true)
  // The learner's own enrolment, written the way the enrolment route writes it.
  d.insert(db.enrollments)
    .values({ courseId: enrolled, userId: staff.actorId, state: 'active', enrolledAt: Date.now() })
    .run()
})

/** A learner request: the key's own headers, so the principal is the key and not a session. */
const learner = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost:3000/api/curriculum${path}`, {
    method,
    headers: {
      ...learnerHeaders,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const staffGet = (path: string) => A.GET(staff.request(`/api/curriculum${path}`, { method: 'GET' }))

describe('a learner outside the course', () => {
  it('is refused the course list rather than served an empty one', async () => {
    const res = await A.GET(learner(`/assignments?courseId=${other}`))
    expect(res.status).toBe(403)
    expect(((await res.json()) as { error: string }).error).toBe('not_enrolled')
  })

  it('cannot open a published assignment from it by id', async () => {
    const res = await A.GET(learner(`/assignments?id=${publishedInOther}`))
    expect(res.status).toBe(404)
  })

  it('cannot hand work in to it', async () => {
    const res = await S.POST(
      learner('/submissions', 'POST', {
        action: 'submit',
        assignmentId: publishedInOther,
        text: 'work for a course I am not in',
      }),
    )
    expect(res.status).toBe(403)
    // A restricted key never reaches the enrolment check here: POST /submissions asks for
    // `study.state` (submissions/route.ts:118), and no scope in SCOPE_CAPABILITIES grants it
    // (packages/core/src/publicapi/scopes.ts:75-78). The not_enrolled refusal behind that gate is
    // covered by the issue on the member-session path, not by this suite.
    expect(((await res.json()) as { error: string }).error).toBe('Not allowed')
  })
})

describe('a learner inside the course', () => {
  it('reads published work only', async () => {
    const res = await A.GET(learner(`/assignments?courseId=${enrolled}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      role: string
      assignments: { id: number; state: string }[]
    }
    expect(body.role).toBe('learner')
    expect(body.assignments.map((a) => a.id)).toEqual([publishedInEnrolled])
    expect(body.assignments.every((a) => a.state === 'published')).toBe(true)
  })

  it('still answers 404 for a draft, even in their own course', async () => {
    const res = await A.GET(learner(`/assignments?id=${draftInEnrolled}`))
    expect(res.status).toBe(404)
  })

  it('opens the published assignment, and the submit itself needs the owner session', async () => {
    const one = await A.GET(learner(`/assignments?id=${publishedInEnrolled}`))
    expect(one.status).toBe(200)
    const submitted = await S.POST(
      learner('/submissions', 'POST', {
        action: 'submit',
        assignmentId: publishedInEnrolled,
        text: 'my work',
      }),
    )
    // The read is the learner's; the write is not, because study.state is owner-only
    // (submissions/route.ts:118, scopes.ts:75-78). The receipt shape is unchanged for the owner
    // session, which is the only session that can reach it.
    expect(submitted.status).toBe(403)
    expect(((await submitted.json()) as { error: string }).error).toBe('Not allowed')
  })

  it('lists only their own enrolled work under mine=1', async () => {
    const res = await A.GET(learner('/assignments?mine=1'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      role: string
      work: { courseId: number; assignments: { id: number }[] }[]
    }
    expect(body.role).toBe('learner')
    expect(body.work.map((c) => c.courseId)).toEqual([enrolled])
    expect(body.work[0]!.assignments.map((a) => a.id)).toEqual([publishedInEnrolled])
  })
})

describe('course staff', () => {
  it('still reads their own drafts, on the staff query', async () => {
    const res = await staffGet(`/assignments?courseId=${enrolled}`)
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      role: string
      assignments: { id: number; state: string }[]
    }
    expect(body.role).toBe('publisher')
    expect(body.assignments.map((a) => a.id)).toEqual([draftInEnrolled, publishedInEnrolled])
    expect(body.assignments.some((a) => a.state === 'draft')).toBe(true)
  })

  it('reads a draft by id, which the learner cannot', async () => {
    expect((await staffGet(`/assignments?id=${draftInEnrolled}`)).status).toBe(200)
  })
})
