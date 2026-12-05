/** /api/curriculum/learner-export through the handler, with the real owner session (LMS-203). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exp-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/learner-export/route')
const url = 'http://x/api/curriculum/learner-export'
const post = (body: Record<string, unknown> = {}, qs = '') =>
  new Request(`${url}${qs}`, {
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
  const courseId = client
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
  client.insert(db.enrollments).values({ courseId, userId: 'classmate', state: 'active' }).run()
  for (const [userId, reference, text] of [
    [me, 'MINE1', 'my own words'],
    ['classmate', 'THEIRS', 'classmate secret words'],
  ] as const) {
    client
      .insert(db.submissions)
      .values({ assignmentId: a.id, userId, text, checksum: 'c', reference, submittedAt: 5 })
      .run()
  }
  R = await import('../src/server/handlers/curriculum/learner-export/route')
})

describe('learner export API', () => {
  it('states the format and the exclusions before anything runs', async () => {
    const out = (await (await R.GET(new Request(url))).json()) as {
      format: string
      excludes: { what: string }[]
    }
    expect(out.format).toContain('Markdown')
    expect(out.excludes.length).toBeGreaterThan(3)
  })

  it("exports the caller's own work, leaves out a classmate's, and states the exclusion", async () => {
    const res = await R.POST(post())
    expect(res.status).toBe(200)
    const out = (await res.json()) as {
      markdown: string
      counts: { submissions: number; courses: number }
    }
    expect(out.markdown).toContain('my own words')
    expect(out.markdown).not.toContain('classmate secret words')
    expect(out.markdown).not.toContain('THEIRS')
    expect(out.markdown).toContain("A classmate's submissions and work")
    expect(out.counts).toMatchObject({ courses: 1, submissions: 1 })
  })

  it('refuses a request that names another learner, in the query or in the body', async () => {
    expect((await R.POST(post({}, '?userId=classmate'))).status).toBe(403)
    expect((await R.GET(new Request(`${url}?learnerId=classmate`))).status).toBe(403)
    expect((await R.POST(post({ userId: 'classmate' }))).status).toBeGreaterThanOrEqual(400)
  })

  it('is a copy: a second export gives the same counts and nothing was removed', async () => {
    const a = (await (await R.POST(post())).json()) as { counts: unknown }
    const b = (await (await R.POST(post())).json()) as { counts: unknown }
    expect(b.counts).toEqual(a.counts)
  })
})
