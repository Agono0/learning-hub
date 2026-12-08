/** /api/curriculum/certificate-lifecycle and certificate-check through the handlers, with the real owner session. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CHECK_DISCLAIMER } from '@learning-hub/core/courses'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cert-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let L: typeof import('../src/server/handlers/curriculum/certificate-lifecycle/route')
let C: typeof import('../src/server/handlers/curriculum/certificate-check/route')
let courseId = 0
let code = ''
let ownerId = ''
const post = (body: Record<string, unknown>) =>
  new Request('http://x/api/curriculum/certificate-lifecycle', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const view = async () =>
  (await (
    await L.GET(new Request(`http://x/api/curriculum/certificate-lifecycle?courseId=${courseId}`))
  ).json()) as { staff: boolean; certificate: Record<string, unknown> | null }
const check = async (c: string) =>
  (await (
    await C.GET(new Request(`http://x/api/curriculum/certificate-check?code=${c}`))
  ).json()) as {
    ok: boolean
    check: Record<string, unknown>
    disclaimer: string
  }

beforeAll(async () => {
  ownerId = await (await import('./helpers/owner-auth')).testOwnerId()
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!.id
  const unit = client.insert(db.units).values({ courseId, title: 'U' }).returning().all()[0]!
  const lesson = client
    .insert(db.lessons)
    .values({ unitId: unit.id, title: 'One' })
    .returning()
    .all()[0]!
  client
    .insert(db.lessonProgress)
    .values({
      lessonId: lesson.id,
      userId: ownerId,
      status: 'completed',
      startedAt: 'x',
      completedAt: 'x',
      updatedAt: 'x',
    })
    .run()
  client.insert(db.enrollments).values({ courseId, userId: 'a', state: 'active' }).run()
  db.setCompletionRule(
    courseId,
    { minLessonCompletion: 1, requireFinalExam: false, examPassScore: 0.7, requireProjects: false },
    { id: 'x', role: 'publisher' },
  )
  code = db.issueCertificate({ workspaceId: null }, courseId, ownerId).issued!.code
  L = await import('../src/server/handlers/curriculum/certificate-lifecycle/route')
  C = await import('../src/server/handlers/curriculum/certificate-check/route')
})

describe('certificate lifecycle API', () => {
  it('returns the certificate with no expiry when the course states no period', async () => {
    const out = await view()
    expect(out.certificate).toMatchObject({ code, state: 'issued', expiresAt: null })
  })

  it('refuses a body that names another actor, and unknown fields', async () => {
    const res = await L.POST(post({ action: 'reissue', courseId, actorId: 'someone-else' }))
    expect(res.status).toBeGreaterThanOrEqual(400)
    const read = await L.GET(
      new Request(`http://x/api/curriculum/certificate-lifecycle?courseId=${courseId}&userId=z`),
    )
    expect(read.status).toBe(403)
  })

  it('lets course staff read the certificate of a learner they name', async () => {
    const res = await L.GET(
      new Request(
        `http://x/api/curriculum/certificate-lifecycle?courseId=${courseId}&learnerId=learner-z`,
      ),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { certificate: unknown }).certificate).toBeNull()
  })

  it('does not re-issue without an audit and says why', async () => {
    const res = await L.POST(post({ action: 'reissue', courseId }))
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: string }).error).toBe('audit_missing')
  })

  it('re-issues with the same code after a passing audit', async () => {
    const audits = await import('../src/server/handlers/curriculum/completion-audits/route')
    await audits.POST(
      new Request('http://x/api/curriculum/completion-audits', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'run', courseId }),
      }),
    )
    const res = await L.POST(post({ action: 'reissue', courseId }))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { result: { code: string } }).result.code).toBe(code)
  })

  it('checks a code: title and state only, partial codes are not found', async () => {
    const found = await check(code)
    expect(found.check).toMatchObject({ found: true, state: 'issued', courseTitle: 'Drawing' })
    expect(found.disclaimer).toContain(CHECK_DISCLAIMER)
    expect((await check(code.slice(0, 7))).check).toEqual({ found: false })
  })

  it('revokes for staff, hides the reason from the check and refuses a second revoke', async () => {
    expect((await L.POST(post({ action: 'revoke', courseId, reason: 'nope' }))).status).toBe(400)
    const res = await L.POST(
      post({ action: 'revoke', courseId, reason: 'issued_in_error', note: 'wrong learner' }),
    )
    expect(res.status).toBe(200)
    const out = await check(code)
    expect(out.check).toMatchObject({ found: true, state: 'revoked', courseTitle: 'Drawing' })
    expect(JSON.stringify(out)).not.toContain('wrong learner')
    expect((await view()).certificate!.revoked).toMatchObject({ reason: 'issued_in_error' })
    expect(
      (await L.POST(post({ action: 'revoke', courseId, reason: 'issued_in_error' }))).status,
    ).toBe(409)
  })

  it('limits lookups per account per minute and says so', async () => {
    let last = 200
    for (let i = 0; i < 12; i++) {
      last = (await C.GET(new Request('http://x/api/curriculum/certificate-check?code=LH-AAAA')))
        .status
    }
    expect(last).toBe(429)
  })
})
