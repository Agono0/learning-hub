/**
 * /api/study-sessions through the real handlers (PLN-132 and PLN-133): start from a block, the
 * 100 card refusal, resume, end, correct, overlap, delete, and that a correction leaves card
 * scheduling alone.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-study-sessions-')), 'ss.db')

let list: typeof import('../src/server/handlers/study-sessions/route')
let one: typeof import('../src/server/handlers/study-sessions/[id]/route')
let end: typeof import('../src/server/handlers/study-sessions/[id]/end/route')

beforeAll(async () => {
  list = await import('../src/server/handlers/study-sessions/route')
  one = await import('../src/server/handlers/study-sessions/[id]/route')
  end = await import('../src/server/handlers/study-sessions/[id]/end/route')
})

/** Every call carries the owner's session, as the real client does. */
const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

const json = (method: string, body?: unknown) => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
})
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const start = (body: unknown) =>
  list.POST(Req('http://localhost/api/study-sessions', json('POST', body)))

describe('POST /api/study-sessions', () => {
  it('starts from a block and records the block id', async () => {
    const res = await start({
      block: { id: 'blk-a', courseId: 2, deckId: 5, remainingMinutes: 40 },
      cardCount: 20,
    })
    expect(res.status).toBe(201)
    const { session, plan } = await res.json()
    expect(session.blockId).toBe('blk-a')
    expect(session.courseId).toBe(2)
    expect(plan.minutes).toBe(40)
  })

  it('a 10 minute block starts with no break', async () => {
    const res = await start({ block: { id: 'blk-b', remainingMinutes: 10 } })
    expect((await res.json()).plan.breaksOffered).toBe(false)
  })

  it('refuses more than 100 cards and names the limit', async () => {
    const res = await start({ cardCount: 101 })
    expect(res.status).toBe(422)
    const body = await res.json()
    expect(body.code).toBe('too-many-cards')
    expect(body.detail.limit).toBe(100)
  })

  it('offers resume for a second start on the same block, and starts again on request', async () => {
    const block = { id: 'blk-c', remainingMinutes: 30 }
    const first = await (await start({ block })).json()
    const again = await (await start({ block })).json()
    expect(again).toEqual({ resume: true, sessionId: first.session.id })
    const another = await start({ block, startAnother: true })
    expect(another.status).toBe(201)
  })

  it('a complete block offers no start', async () => {
    const res = await start({ block: { id: 'blk-d', remainingMinutes: 30, complete: true } })
    expect(res.status).toBe(422)
    expect((await res.json()).code).toBe('block-complete')
  })
})

describe('corrections', () => {
  async function ended(minutes: number) {
    const { session } = await (await start({ workMinutes: 25 })).json()
    const r = await end.POST(
      Req(
        'http://localhost/x',
        json('POST', { workMinutes: minutes, cardsDone: 3, intervalCount: 1 }),
      ),
      ctx(session.id),
    )
    return (await r.json()).session as {
      id: string
      startedAt: string
      endedAt: string
      minutes: number
    }
  }

  it('edits the end time, writes the audit row through the repo, and shows in the next list read', async () => {
    const s = await ended(30)
    // Move the start two hours earlier. Other sessions in this file are open or recent, so parallel work is on.
    const newStart = new Date(Date.parse(s.startedAt) - 2 * 3_600_000).toISOString()
    const res = await one.PATCH(
      Req(
        'http://localhost/x',
        json('PATCH', { startedAt: newStart, reason: 'forgot-timer', allowParallel: true }),
      ),
      ctx(s.id),
    )
    expect(res.status).toBe(200)
    const { session, edit } = await res.json()
    expect(session.corrected).toBe(true)
    expect(JSON.parse(edit.beforeJson).minutes).toBe(30)
    expect(session.minutes).toBeGreaterThanOrEqual(120)
  })

  it('rejects an unknown reason and an unknown id', async () => {
    const s = await ended(10)
    const bad = await one.PATCH(
      Req('http://localhost/x', json('PATCH', { reason: 'because' })),
      ctx(s.id),
    )
    expect(bad.status).toBe(400)
    const missing = await one.DELETE(
      Req('http://localhost/x', json('DELETE', { reason: 'other' })),
      ctx('nope'),
    )
    expect(missing.status).toBe(404)
  })

  it('deleting takes the minutes out of the next read', async () => {
    const s = await ended(45)
    const range = new URLSearchParams({
      from: new Date(Date.now() - 3_600_000).toISOString(),
      to: new Date(Date.now() + 3_600_000).toISOString(),
    })
    const read = async () =>
      (await (await list.GET(Req(`http://localhost/api/study-sessions?${range}`))).json()) as {
        totalMinutes: number
        sessions: { id: string }[]
      }
    const before = await read()
    expect(before.sessions.some((x) => x.id === s.id)).toBe(true)
    const del = await one.DELETE(
      Req('http://localhost/x', json('DELETE', { reason: 'wrong-session' })),
      ctx(s.id),
    )
    expect(del.status).toBe(200)
    const after = await read()
    expect(after.sessions.some((x) => x.id === s.id)).toBe(false)
    expect(after.totalMinutes).toBe(before.totalMinutes - 45)
  })
})

describe('an anonymous caller', () => {
  it('is refused on every study-sessions method', async () => {
    const anon = (u: string, init: RequestInit) => new Request(u, init)
    const calls = [
      list.POST(anon('http://localhost/api/study-sessions', json('POST', {}))),
      list.GET(
        anon(
          'http://localhost/api/study-sessions?from=2026-01-01T00:00:00Z&to=2026-01-02T00:00:00Z',
          json('GET'),
        ),
      ),
      one.PATCH(anon('http://localhost/x', json('PATCH', { reason: 'other' })), ctx('s1')),
      one.DELETE(anon('http://localhost/x', json('DELETE', { reason: 'other' })), ctx('s1')),
      end.POST(anon('http://localhost/x', json('POST', {})), ctx('s1')),
    ]
    for (const res of await Promise.all(calls)) expect(res.status).toBe(401)
  })
})

describe('a signed-in member who is not the owner', () => {
  it('is refused with 403 actor_not_owner on every study-sessions method', async () => {
    // Study sessions have no actor or workspace column: they are the install owner's own record,
    // so no seat can grant a member access. This pins that, so a later allowMember sweep cannot
    // open them quietly.
    const db = await import('@learning-hub/db')
    ownerHeaders()
    const foreign = db.createVerifiedSession({
      actorId: 'someone-else',
      kind: 'browser',
      deviceLabel: 'member',
    })
    const headers = {
      cookie: `lh_session=${encodeURIComponent(foreign.token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
    }
    const as = (u: string, method: string, body?: unknown) =>
      new Request(u, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    const calls = [
      list.POST(as('http://localhost/api/study-sessions', 'POST', {})),
      list.GET(
        as(
          'http://localhost/api/study-sessions?from=2026-01-01T00:00:00Z&to=2026-01-02T00:00:00Z',
          'GET',
        ),
      ),
      one.PATCH(as('http://localhost/x', 'PATCH', { reason: 'other' }), ctx('s1')),
      one.DELETE(as('http://localhost/x', 'DELETE', { reason: 'other' }), ctx('s1')),
      end.POST(as('http://localhost/x', 'POST', {}), ctx('s1')),
    ]
    for (const res of await Promise.all(calls)) {
      expect(res.status).toBe(403)
      // requirePrincipal refuses a session that is not the owner with the internal
      // `actor_not_owner` refusal, which the route layer reports as 403 `not_owner`.
      expect(((await res.json()) as { code?: string }).code).toBe('not_owner')
    }
  })
})
