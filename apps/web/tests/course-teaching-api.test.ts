/**
 * /api/curriculum/teaching through the handler: the teaching line a learner reads, the roster staff
 * manage, and the unstaffed state that pauses enrolment (LMS-056, LMS-205).
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-teachapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const OWNER = await (await import('./helpers/owner-auth')).testOwnerId()

let R: typeof import('../src/server/handlers/curriculum/teaching/route')
let E: typeof import('../src/server/handlers/curriculum/enrolments/route')
let courseId = 0

const post = (body: unknown) =>
  new Request('http://x/api/curriculum/teaching', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const get = async (id: number) =>
  (await (await R.GET(new Request(`http://x/api/curriculum/teaching?courseId=${id}`))).json()) as {
    ok: boolean
    line: { recorded: boolean; unstaffed: boolean; current: { teacherId: string }[] }
    audit: { action: string; teacherId: string }[]
    canManage: boolean
  }

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  client.delete(db.courseTeacherAudit).run()
  client.delete(db.courseTeachers).run()
  client.delete(db.enrollments).run()
  client.delete(db.courses).run()
  client.delete(db.tracks).run()
  const track = client.insert(db.tracks).values({ title: 'Physics' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({
      trackId: track.id,
      title: 'Mechanics',
      language: 'en',
      publishedAt: 1_700_000_000_000,
      enrollmentMode: 'open',
    })
    .returning()
    .all()[0]!.id
  R = await import('../src/server/handlers/curriculum/teaching/route')
  E = await import('../src/server/handlers/curriculum/enrolments/route')
})

describe('the teaching line', () => {
  it('is empty for a course with no recorded teacher, and says so', async () => {
    const body = await get(courseId)
    expect(body.ok).toBe(true)
    expect(body.line).toMatchObject({ recorded: false, unstaffed: false })
    expect(body.canManage).toBe(true)
  })

  it('adds a teacher as the signed-in account, and refuses a body naming another actor', async () => {
    const refused = await R.POST(
      post({
        action: 'add',
        courseId,
        teacherId: OWNER,
        teacherName: 'Nadia',
        role: 'owner',
        actorId: 'somebody-else',
      }),
    )
    expect(refused.status).toBe(403)

    const ok = await R.POST(
      post({ action: 'add', courseId, teacherId: OWNER, teacherName: 'Nadia', role: 'owner' }),
    )
    expect(ok.status).toBe(200)
    const body = (await ok.json()) as { ok: boolean; line: { current: { name: string }[] } }
    expect(body.line.current.map((m) => m.name)).toEqual(['Nadia'])

    const duplicate = await R.POST(
      post({ action: 'add', courseId, teacherId: OWNER, teacherName: 'Nadia', role: 'owner' }),
    )
    expect(duplicate.status).toBe(409)
  })

  it('removes the only teacher, pauses enrolment and keeps the course readable', async () => {
    const removed = await R.POST(post({ action: 'remove', courseId, teacherId: OWNER }))
    expect(removed.status).toBe(200)
    const body = (await removed.json()) as { unstaffed: boolean; line: { unstaffed: boolean } }
    expect(body.unstaffed).toBe(true)
    expect(body.line.unstaffed).toBe(true)

    const line = await get(courseId)
    expect(line.line.unstaffed).toBe(true)
    expect(line.audit.map((row) => `${row.action}:${row.teacherId}`)).toEqual([
      `removed:${OWNER}`,
      `added:${OWNER}`,
    ])

    // Enrolling now is refused with the rule named, and the catalogue says why.
    const enrol = await E.POST(
      new Request('http://x/api/curriculum/enrolments', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'enrol', courseId }),
      }),
    )
    expect(enrol.status).toBe(409)
    expect(((await enrol.json()) as { error: string }).error).toBe('unstaffed')
    const browse = (await (
      await E.GET(new Request('http://x/api/curriculum/enrolments?browse=1'))
    ).json()) as { courses: { courseId: number; unstaffed: boolean }[] }
    expect(browse.courses.find((c) => c.courseId === courseId)!.unstaffed).toBe(true)
  })

  it('restores the course when a teacher is added back, and records it', async () => {
    const back = await R.POST(
      post({
        action: 'add',
        courseId,
        teacherId: 't-returning',
        teacherName: 'Sam',
        role: 'co_teacher',
      }),
    )
    expect(back.status).toBe(200)
    expect(((await back.json()) as { restaffed: boolean }).restaffed).toBe(true)
    const line = await get(courseId)
    expect(line.line.unstaffed).toBe(false)
    expect(line.line.current.map((m) => m.teacherId)).toEqual(['t-returning'])

    const enrol = await E.POST(
      new Request('http://x/api/curriculum/enrolments', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'enrol', courseId }),
      }),
    )
    expect(enrol.status).toBe(200)
  })
})
