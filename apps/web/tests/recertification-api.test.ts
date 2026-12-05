/** /api/curriculum/recertification through the handler, as course staff (LMS-137). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-recert-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/recertification/route')
const url = 'http://x/api/curriculum/recertification'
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
  const courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!.id
  client
    .insert(db.certificates)
    .values({ courseId, code: 'AAAAAAAAAA', issuedAt: 'x', snapshot: {} })
    .run()
  R = await import('../src/server/handlers/curriculum/recertification/route')
})

describe('recertification API', () => {
  it('previews with no change, and carries the latest run', async () => {
    const res = await R.GET(new Request(url))
    expect(res.status).toBe(200)
    const out = (await res.json()) as {
      preview: { total: number; wouldFail: number }
      run: unknown
    }
    expect(out.preview).toMatchObject({ total: 1, wouldFail: 1 })
    expect(out.run).toBeNull()
  })

  it('refuses a named actor in the query or the body', async () => {
    expect((await R.GET(new Request(`${url}?actorId=x`))).status).toBe(403)
    expect((await R.POST(post({ action: 'run', actorId: 'x' }))).status).toBeGreaterThanOrEqual(400)
  })

  it('runs a batch, then refuses to carry on a finished run and to stop it', async () => {
    const res = await R.POST(post({ action: 'run' }))
    expect(res.status).toBe(200)
    const out = (await res.json()) as {
      run: { id: number; state: string; counts: { failed: number } }
    }
    expect(out.run.state).toBe('done')
    expect(out.run.counts.failed).toBe(1)
    expect((await R.POST(post({ action: 'run', runId: out.run.id }))).status).toBe(409)
    expect((await R.POST(post({ action: 'stop', runId: out.run.id }))).status).toBe(409)
    expect((await R.POST(post({ action: 'stop', runId: 9999 }))).status).toBe(404)
  })

  it('reports the run it just finished beside the preview', async () => {
    const started = (await (await R.POST(post({ action: 'run' }))).json()) as {
      run: { id: number; state: string }
    }
    expect(started.run.state).toBe('done')
    const res = await R.GET(new Request(url))
    expect(res.status).toBe(200)
    const after = (await res.json()) as {
      run: { id: number; state: string; counts: { failed: number } } | null
    }
    expect(after.run).toMatchObject({ id: started.run.id, state: 'done' })
    expect(after.run!.counts.failed).toBe(1)
  })
})
