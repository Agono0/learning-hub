/** /api/curriculum/learner-record through the handler, with the real owner session (LMS-200). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-rec-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/learner-record/route')
let courseId = 0
const get = (qs: string) => new Request(`http://x/api/curriculum/learner-record?${qs}`)
const post = (body: Record<string, unknown>) =>
  new Request('http://x/api/curriculum/learner-record', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const { testOwnerId } = await import('./helpers/owner-auth')
  const me = await testOwnerId()
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!.id
  const a = client
    .insert(db.assignments)
    .values({ courseId, title: 'Still life', createdAt: 1, updatedAt: 1 })
    .returning()
    .all()[0]!
  client.insert(db.enrollments).values({ courseId, userId: me, state: 'active' }).run()
  for (const [userId, reference] of [
    [me, 'MINE1'],
    ['someone-else', 'THEIRS'],
  ] as const) {
    client
      .insert(db.submissions)
      .values({
        assignmentId: a.id,
        userId,
        text: 'work',
        checksum: 'c',
        reference,
        submittedAt: 5,
      })
      .run()
  }
  R = await import('../src/server/handlers/curriculum/learner-record/route')
})

describe('learner record API', () => {
  it("returns the caller's own submissions and never another learner's", async () => {
    const out = (await (await R.GET(get(`courseId=${courseId}`))).json()) as {
      record: { submissions: { reference: string }[]; retention: { phase: string } }
    }
    expect(out.record.submissions.map((s) => s.reference)).toEqual(['MINE1'])
    expect(out.record.retention.phase).toBe('active')
  })

  it('refuses a request that names another learner', async () => {
    const res = await R.GET(get(`courseId=${courseId}&userId=someone-else`))
    expect(res.status).toBe(403)
  })

  it('needs a course id, and 404s an unknown course', async () => {
    expect((await R.GET(get(''))).status).toBe(400)
    expect((await R.GET(get('courseId=99999'))).status).toBe(404)
  })

  it('has no warning to acknowledge while the course is still open', async () => {
    expect((await R.POST(post({ action: 'ack', courseId }))).status).toBe(409)
  })

  it('rejects a body that carries a learner id', async () => {
    const res = await R.POST(post({ action: 'ack', courseId, userId: 'someone-else' }))
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})
