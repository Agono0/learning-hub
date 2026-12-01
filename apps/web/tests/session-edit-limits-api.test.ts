/** SPR-801 and SPR-802: bad session edits answer 400, a deleted session answers 404. */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sedit-')), 's.db')

let sess: typeof import('../src/server/handlers/sessions/[id]/route')
let notes: typeof import('../src/server/handlers/session-notes/[id]/route')
let db: typeof import('@learning-hub/db')

const patch = (
  h: { PATCH: (r: Request, c?: unknown) => Promise<Response> },
  id: string,
  b: unknown,
) =>
  h.PATCH(
    Req('http://localhost/x', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(b),
    }),
    { params: Promise.resolve({ id }) },
  )

beforeAll(async () => {
  db = await import('@learning-hub/db')
  sess = await import('../src/server/handlers/sessions/[id]/route')
  notes = await import('../src/server/handlers/session-notes/[id]/route')
})

describe('PATCH /api/sessions/:id', () => {
  it('rejects endedAt before the start, keeps the record, 404 once deleted', async () => {
    const rec = db.insertSessionRecord({
      id: 'sess-edit-1',
      segments: [{ startedAt: '2026-11-20T10:00:00Z', endedAt: '2026-11-20T10:25:00Z' }],
      plannedMinutes: 25,
      breaks: 0,
      localDate: '2026-11-20',
    })!
    const bad = await patch(sess, rec.id, { endedAt: '2026-11-20T09:00:00Z' })
    expect(bad.status).toBe(400)
    expect(db.getSessionRecord(rec.id)!.endedAt).toBe(rec.endedAt)
    expect((await patch(sess, rec.id, { endedAt: '2026-11-20T10:30:00Z' })).status).toBe(200)
    db.deleteSessionRecord(rec.id)
    expect((await patch(sess, rec.id, { rating: 3 })).status).toBe(404)
  })
})

describe('PATCH /api/session-notes/:id', () => {
  it('answers 400 over 2000 characters instead of cutting the text', async () => {
    const res = await patch(notes, 'missing-note', { text: 'a'.repeat(2001) })
    expect(res.status).toBe(400)
  })
  it('accepts exactly 2000 characters past validation (unknown id then answers 404)', async () => {
    expect((await patch(notes, 'missing-note', { text: 'a'.repeat(2000) })).status).toBe(404)
  })
})

describe('POST /api/session-notes', () => {
  it('answers 400 over 2000 characters and 201 at exactly 2000', async () => {
    const route = await import('../src/server/handlers/session-notes/route')
    const post = (text: string) =>
      route.POST(
        Req('http://localhost/api/session-notes', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text, offsetSeconds: 0 }),
        }),
      )
    expect((await post('a'.repeat(2001))).status).toBe(400)
    expect((await post('a'.repeat(2000))).status).toBe(201)
  })
})
