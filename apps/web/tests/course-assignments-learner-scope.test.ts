/**
 * The assignments route as a learner reaches it: published work of a course they are enrolled in,
 * and a refusal for a course they are not. The staff desk keeps its drafts on a different query.
 *
 * Every request here goes through the real handler with a real credential. The staff side uses the
 * paired owner's session. The learner side is two credentials on purpose, because the two routes
 * answer different ones:
 *
 *  - reading assignments is open to the owner, to a key (its scopes carry no `coursesStaff`, so
 *    `hasCapability` decides the role) and to a member whose seat holds `content.read`, so those
 *    requests carry `mintRestrictedKey(staff)`;
 *  - handing work in is a session and nothing else (`requireSessionOnly`), and reading it back is a
 *    member's own rows, so the learner who submits and reads is a real member - seat, session, not
 *    the owner - built by `makeTestMember({ role: 'viewer' })`.
 *
 * The submission is filed against the verified actor and refused for a course that actor is not
 * enrolled in, so the member tests below cover both the admission and the scoping it rests on.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scope-')), 'scope.db')

let A: typeof import('../src/server/handlers/curriculum/assignments/route')
let S: typeof import('../src/server/handlers/curriculum/submissions/route')
let staff: TestOwner
let member: TestMember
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
  member = await makeTestMember({ role: 'viewer' })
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
  // The enrolments, written the way the enrolment route writes them: the key's learner (the owner
  // the key was minted by) in the enrolled course, and the member in the same one.
  d.insert(db.enrollments)
    .values({ courseId: enrolled, userId: staff.actorId, state: 'active', enrolledAt: Date.now() })
    .run()
  d.insert(db.enrollments)
    .values({ courseId: enrolled, userId: member.actorId, state: 'active', enrolledAt: Date.now() })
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

/** A member request: the member's session, so the principal is a person who is not the owner. */
const asMember = (path: string, method = 'POST', body?: unknown) =>
  member.request(`/api/curriculum${path}`, {
    method,
    ...(body === undefined ? {} : { json: body }),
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

  it('cannot hand work in to it, even with a session of their own', async () => {
    const res = await S.POST(
      asMember('/submissions', 'POST', {
        action: 'submit',
        assignmentId: publishedInOther,
        text: 'work for a course I am not in',
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { error: string }).error).toBe('not_enrolled')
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

describe('handing work in', () => {
  it('files it against the member who handed it in', async () => {
    const opened = await A.GET(learner(`/assignments?id=${publishedInEnrolled}`))
    expect(opened.status).toBe(200)
    const res = await S.POST(
      asMember('/submissions', 'POST', {
        action: 'submit',
        assignmentId: publishedInEnrolled,
        text: 'my work',
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { submission: { reference: string } }
    expect(body.submission.reference).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/)
    // Reading it back is what the composer does on mount, and what the receipt box does by
    // reference. Both are the learner's own rows: the read is keyed by the verified actor.
    const receipt = await S.GET(
      member.request(`/api/curriculum/submissions?assignmentId=${publishedInEnrolled}`, {
        method: 'GET',
      }),
    )
    expect(receipt.status).toBe(200)
    const readBack = (await receipt.json()) as {
      submission: { reference: string } | null
      receipt: { reference: string } | null
      versions: { versionNo: number }[]
    }
    expect(readBack.submission?.reference).toBe(body.submission.reference)
    expect(readBack.receipt?.reference).toBe(body.submission.reference)
    expect(readBack.versions.map((v) => v.versionNo)).toEqual([1])
    const byReference = await S.GET(
      member.request(`/api/curriculum/submissions?reference=${body.submission.reference}`, {
        method: 'GET',
      }),
    )
    expect(byReference.status).toBe(200)
    expect(
      ((await byReference.json()) as { receipt: { reference: string } }).receipt.reference,
    ).toBe(body.submission.reference)
  })

  it('answers another learner nothing, on the same assignment and on the reference', async () => {
    const theirs = await S.POST(
      asMember('/submissions', 'POST', {
        action: 'submit',
        assignmentId: publishedInEnrolled,
        text: 'my work',
      }),
    )
    expect(theirs.status).toBe(200)
    const { submission } = (await theirs.json()) as { submission: { reference: string } }
    // A second member of the same workspace, seated the way a learner is: no seat here means no
    // rows of their own, and a reference answers 404 rather than somebody else's receipt.
    const other = await makeTestMember({ role: 'viewer', workspaceId: member.workspaceId })
    const rows = await S.GET(
      other.request(`/api/curriculum/submissions?assignmentId=${publishedInEnrolled}`, {
        method: 'GET',
      }),
    )
    expect(rows.status).toBe(200)
    expect(((await rows.json()) as { submission: unknown }).submission).toBeNull()
    const byReference = await S.GET(
      other.request(`/api/curriculum/submissions?reference=${submission.reference}`, {
        method: 'GET',
      }),
    )
    expect(byReference.status).toBe(404)
    expect(((await byReference.json()) as { error: string }).error).toBe('unknown_reference')
  })

  it('leaves the owner able to hand work in, unchanged', async () => {
    const res = await S.POST(
      staff.request('/api/curriculum/submissions', {
        method: 'POST',
        json: { action: 'submit', assignmentId: publishedInEnrolled, text: 'the owner, working' },
      }),
    )
    expect(res.status).toBe(200)
  })

  it('still refuses an API key, with session_required', async () => {
    const res = await S.POST(
      learner('/submissions', 'POST', {
        action: 'submit',
        assignmentId: publishedInEnrolled,
        text: 'a key, not a person',
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code: string }).code).toBe('session_required')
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

describe('course staff who are also enrolled in the course', () => {
  it('reads their own work next to the desk, published only', async () => {
    // The owner is enrolled in `enrolled` in beforeAll. Being staff does not take the learner
    // branch away: the page renders the composer from this answer, and the owner of a single-user
    // install is the person it was built for.
    const res = await A.GET(staff.request('/api/curriculum/assignments?mine=1', { method: 'GET' }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      role: string
      work: { courseId: number; assignments: { id: number; state: string }[] }[]
    }
    expect(body.role).toBe('publisher')
    expect(body.work.map((c) => c.courseId)).toEqual([enrolled])
    expect(body.work[0]!.assignments.map((a) => a.id)).toEqual([publishedInEnrolled])
    expect(body.work[0]!.assignments.every((a) => a.state === 'published')).toBe(true)
  })
})
