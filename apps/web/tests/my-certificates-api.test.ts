/** /api/curriculum/my-certificates through the handler, with the real owner session. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-mycert-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/my-certificates/route')
const url = 'http://x/api/curriculum/my-certificates'

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const { testOwnerId } = await import('./helpers/owner-auth')
  const me = await testOwnerId()
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  for (const [title, userId, code] of [
    ['Mine', me, 'MINE000001'],
    ['Theirs', 'classmate', 'THEI000001'],
  ] as const) {
    const courseId = client
      .insert(db.courses)
      .values({ trackId: track.id, title })
      .returning()
      .all()[0]!.id
    client.insert(db.enrollments).values({ courseId, userId, state: 'active' }).run()
    client
      .insert(db.certificates)
      .values({ courseId, userId, code, issuedAt: '2026-05-01T00:00:00.000Z', snapshot: {} })
      .run()
  }
  R = await import('../src/server/handlers/curriculum/my-certificates/route')
})

describe('my certificates API', () => {
  it("returns the caller's certificate and not a classmate's", async () => {
    const out = (await (await R.GET(new Request(url))).json()) as {
      certificates: { code: string }[]
    }
    expect(out.certificates.map((c) => c.code)).toEqual(['MINE000001'])
  })
  it('refuses a query that names another learner', async () => {
    for (const q of ['userId', 'learnerId', 'actorId']) {
      expect((await R.GET(new Request(`${url}?${q}=classmate`))).status).toBe(403)
    }
  })
})
