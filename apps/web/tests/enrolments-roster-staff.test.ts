/** /api/curriculum/enrolments roster mode: the course's learners, for course staff only. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-roster-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let role: 'publisher' | 'learner' = 'publisher'
vi.mock('@/server/curriculum-identity', async (orig) => {
  const actual = (await orig()) as typeof import('../src/server/curriculum-identity')
  return {
    ...actual,
    courseActor: async (req: Request) => ({ ...(await actual.courseActor(req)), role }),
  }
})

let E: typeof import('../src/server/handlers/curriculum/enrolments/route')
let courseId = 0
let ownerId = ''

const roster = async () => {
  const res = await E.GET(
    new Request(`http://x/api/curriculum/enrolments?courseId=${courseId}&roster=1`),
  )
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

/** The branch every course page takes: one courseId, no roster flag (#4924). */
const courseBranch = async (id: number) => {
  const res = await E.GET(new Request(`http://x/api/curriculum/enrolments?courseId=${id}`))
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

beforeAll(async () => {
  E = await import('../src/server/handlers/curriculum/enrolments/route')
  ownerId = await (await import('./helpers/owner-auth')).testOwnerId()
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!.id
  client.insert(db.enrollments).values({ courseId, userId: ownerId, state: 'active' }).run()
})

describe('the enrolment roster', () => {
  it('answers staff with who is enrolled', async () => {
    role = 'publisher'
    const out = await roster()
    expect(out.status).toBe(200)
    expect(out.body.ok).toBe(true)
    expect((out.body.learners as { userId: string }[]).map((l) => l.userId)).toContain(ownerId)
  })

  it('refuses a caller who is not course staff', async () => {
    role = 'learner'
    const out = await roster()
    expect(out.status).toBe(403)
    expect(out.body.error).toBe('Only course staff can do that')
  })

  it('does not hand the roster to a learner on the course branch', async () => {
    role = 'learner'
    const out = await courseBranch(courseId)
    expect(out.status).toBe(200)
    expect(out.body.ok).toBe(true)
    expect(out.body.view).toBeTruthy()
    // Absent, not empty: the field is `undefined` for a non-publisher and JSON drops it.
    expect('learners' in out.body).toBe(false)
  })

  it('keeps the roster for course staff on the course branch', async () => {
    role = 'publisher'
    const out = await courseBranch(courseId)
    expect(out.status).toBe(200)
    expect((out.body.learners as { userId: string }[]).map((l) => l.userId)).toContain(ownerId)
  })

  it('answers an unknown course with 404 on the course branch', async () => {
    role = 'learner'
    const out = await courseBranch(999999)
    expect(out.status).toBe(404)
    expect(out.body.error).toBe('unknown_course')
  })
})
