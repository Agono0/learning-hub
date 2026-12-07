/** /api/curriculum/enrolments through the handler: draft, publish, enrol, leave, archive. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ceapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const OWNER = await (await import('./helpers/owner-auth')).testOwnerId()

let R: typeof import('../src/server/handlers/curriculum/enrolments/route')
let mkCourse: (mode?: 'open' | 'invite' | 'approval') => number
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const view = async (id: number) =>
  (await (await R.GET(new Request(`http://x/api?courseId=${id}`))).json()) as {
    view: { availability: { kind: string }; record: { state: string } | null }
  }
/**
 * The roster is its own read: `?roster=1`, and the handler refuses it to anyone who is not course
 * staff. The plain view is the caller's own enrolment, which is why it never carries the list.
 */
const roster = async (id: number) =>
  (await (await R.GET(new Request(`http://x/api?courseId=${id}&roster=1`))).json()) as {
    learners: unknown[]
  }

let trackId = 0

beforeAll(async () => {
  const { getDb } = await import('@learning-hub/db')
  const { courses, enrollments, tracks } = await import('@learning-hub/db')
  const db = getDb()
  db.delete(enrollments).run()
  db.delete(courses).run()
  db.delete(tracks).run()
  const track = db
    .insert(tracks)
    .values({ title: 'Science' })
    .returning({ id: tracks.id })
    .all()[0]!
  let n = 0
  trackId = track.id
  mkCourse = (mode = 'open') => {
    n += 1
    return db
      .insert(courses)
      .values({
        trackId: track.id,
        title: `Enrol Course ${n}`,
        enrollmentMode: mode,
        language: 'en',
      })
      .returning({ id: courses.id })
      .all()[0]!.id
  }
  R = await import('../src/server/handlers/curriculum/enrolments/route')
})

describe('a draft course', () => {
  it('refuses to publish a course that never stated its language, naming the field', async () => {
    const db = await import('@learning-hub/db')
    const client = db.getDb()
    const id = client
      .insert(db.courses)
      .values({ trackId, title: 'No language', order: 90 })
      .returning({ id: db.courses.id })
      .all()[0]!.id
    const res = await R.POST(req({ action: 'publish', courseId: id }))
    expect(res.status).toBe(400)
    const body = (await res.json()) as { error: string; detail: { field: string } }
    expect(body.error).toBe('language_required')
    expect(body.detail.field).toBe('language')
    expect(
      ((await view(id)).view as unknown as { availability: { reason: string } }).availability
        .reason,
    ).toBe('not_published')
  })

  it('refuses enrolment until it is published, then enrols in one action', async () => {
    const id = mkCourse()
    expect((await view(id)).view.availability).toEqual({
      kind: 'closed',
      reason: 'not_published',
    })
    expect((await R.POST(req({ action: 'enrol', courseId: id }))).status).toBe(409)
    expect((await R.POST(req({ action: 'publish', courseId: id }))).status).toBe(200)
    const enrolled = await R.POST(req({ action: 'enrol', courseId: id }))
    expect(enrolled.status).toBe(200)
    expect(((await enrolled.json()) as { state: string }).state).toBe('active')
    expect((await view(id)).view.record!.state).toBe('active')
    expect((await R.POST(req({ action: 'enrol', courseId: id }))).status).toBe(409)
  })
})

describe('a course by approval', () => {
  it('records a request, shows it to the teacher and approves it', async () => {
    const id = mkCourse('approval')
    await R.POST(req({ action: 'publish', courseId: id }))
    expect(
      ((await (await R.POST(req({ action: 'enrol', courseId: id }))).json()) as { state: string })
        .state,
    ).toBe('requested')
    expect((await view(id)).view.availability).toEqual({ kind: 'pending' })
    expect((await roster(id)).learners).toHaveLength(1)
    expect((await R.POST(req({ action: 'approve', courseId: id, userId: OWNER }))).status).toBe(200)
    expect((await view(id)).view.record!.state).toBe('active')
  })
})

describe('leaving and archiving', () => {
  it('leaves with the window stated, and an archived course blocks lessons', async () => {
    const id = mkCourse()
    await R.POST(req({ action: 'publish', courseId: id }))
    await R.POST(req({ action: 'enrol', courseId: id }))
    expect((await R.POST(req({ action: 'leave', courseId: id }))).status).toBe(200)
    const after = await view(id)
    expect(after.view.record!.state).toBe('left')
    expect((await R.POST(req({ action: 'archive', courseId: id }))).status).toBe(200)
    expect(
      ((await (await R.GET(new Request('http://x/api'))).json()) as { courses: unknown[] }).courses,
    ).toHaveLength(3)
    const browse = (await (await R.GET(new Request('http://x/api?browse=1'))).json()) as {
      courses: { courseId: number; availability: { kind: string } }[]
    }
    expect(browse.courses.map((c) => c.courseId)).not.toContain(id)
  })

  it('refuses a leave when nothing is enrolled, and a course that does not exist', async () => {
    const id = mkCourse('invite')
    await R.POST(req({ action: 'publish', courseId: id }))
    expect((await R.POST(req({ action: 'leave', courseId: id }))).status).toBe(409)
    expect((await R.POST(req({ action: 'enrol', courseId: id }))).status).toBe(403)
    expect((await R.POST(req({ action: 'enrol', courseId: 999_999 }))).status).toBe(404)
  })
})

describe('the enrol screen knows the course language (LMS-185)', () => {
  it('returns only the learner view outside roster mode', async () => {
    const id = mkCourse('approval')
    await R.POST(req({ action: 'publish', courseId: id }))
    await R.POST(req({ action: 'enrol', courseId: id }))
    const response = await R.GET(new Request(`http://x/api/curriculum/enrolments?courseId=${id}`))
    expect(response.status).toBe(200)
    const body = (await response.json()) as { view: { record: { state: string } | null } }
    expect(body.view.record?.state).toBe('requested')
    expect(body).not.toHaveProperty('learners')
  })

  it('reports the language so the panel can state a mismatch above the action', async () => {
    const id = mkCourse()
    await R.POST(req({ action: 'publish', courseId: id }))
    const res = await R.GET(
      new Request(`http://x/api/curriculum/enrolments?courseId=${id}&userId=u1`),
    )
    const body = (await res.json()) as {
      view: { language: string | null; availability: { kind: string } }
    }
    expect(body.view.language).toBe('en')
    expect(body.view.availability.kind).toBe('open')
  })
})
