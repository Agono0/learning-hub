/** /api/curriculum/pass-mark through the handler, as course staff (LMS-027, LMS-225). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pm-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/pass-mark/route')
let courseId = 0
const url = 'http://x/api/curriculum/pass-mark'
const post = (body: Record<string, unknown>) =>
  new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({
      trackId: track.id,
      title: 'Drawing',
      spec: { finalExam: { exercises: [], passScore: 0.8 } } as never,
    })
    .returning()
    .all()[0]!.id
  R = await import('../src/server/handlers/curriculum/pass-mark/route')
})

describe('pass mark API', () => {
  it('reads the mark in force, sets a percent exactly, and clears it', async () => {
    const get = async () =>
      (await (await R.GET(new Request(`${url}?courseId=${courseId}`))).json()) as {
        view: { effective: number; ownMark: number | null }
      }
    expect((await get()).view.effective).toBe(0.8)
    const res = await R.POST(post({ courseId, percent: 72.5 }))
    expect(res.status).toBe(200)
    expect((await get()).view).toMatchObject({ effective: 0.725, ownMark: 0.725 })
    expect((await R.POST(post({ courseId, percent: null }))).status).toBe(200)
    expect((await get()).view.ownMark).toBeNull()
  })

  it('refuses 0 percent, an actor in the body or query, an unknown course and a missing id', async () => {
    expect((await R.POST(post({ courseId, percent: 0 }))).status).toBe(400)
    expect(
      (await R.POST(post({ courseId, percent: 50, actorId: 'x' }))).status,
    ).toBeGreaterThanOrEqual(400)
    expect((await R.GET(new Request(`${url}?courseId=${courseId}&actorId=x`))).status).toBe(403)
    expect((await R.GET(new Request(`${url}?courseId=99999`))).status).toBe(404)
    expect((await R.GET(new Request(url))).status).toBe(400)
  })
})
