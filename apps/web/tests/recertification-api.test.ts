/** /api/curriculum/recertification (LMS-137) through the handler: the preview, and the latest run after one finishes. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-recert-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/recertification/route')
let courseId = 0

const get = async (query = '') =>
  (await (await R.GET(new Request(`http://x/api/curriculum/recertification${query}`))).json()) as {
    ok: boolean
    preview: { total: number; wouldReissue: number }
    run: { id: number; courseId: number | null; state: string; counts: Record<string, unknown> } | null
  }

const post = async (body: Record<string, unknown>) =>
  (await (
    await R.POST(
      new Request('http://x/api/curriculum/recertification', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    )
  ).json()) as { ok: boolean; run?: { id: number; state: string }; error?: string }

beforeAll(async () => {
  R = await import('../src/server/handlers/curriculum/recertification/route')
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!.id
  // One certificate on the course with no audit behind it: a run counts it as a failure and finishes.
  client
    .insert(db.certificates)
    .values({ courseId, code: 'LH-RECERT-1', issuedAt: '2026-01-01T00:00:00.000Z', snapshot: {} })
    .run()
})

describe('the recertification route', () => {
  it('has no run before one starts, and reports the finished run after', async () => {
    const before = await get(`?courseId=${courseId}`)
    expect(before.ok).toBe(true)
    expect(before.run).toBeNull()
    expect(before.preview.total).toBe(1)

    const started = await post({ action: 'run', courseId })
    expect(started.ok).toBe(true)
    expect(started.run!.state).toBe('done')

    const after = await get(`?courseId=${courseId}`)
    expect(after.run).toMatchObject({ id: started.run!.id, courseId, state: 'done' })
    expect(after.run!.counts).toMatchObject({ total: 1, processed: 1, failed: 1 })
    expect(after.run!.counts.failures).toEqual({ audit_missing: 1 })
  })
})
