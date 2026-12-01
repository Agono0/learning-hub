/**
 * Session API (PRM-350, PRM-353, PRM-354, PRM-356): start a row, list it with the current one
 * marked, end one, end all others, flip stay-signed-in, and the per-request decision.
 *
 * Real handlers over a temp SQLite file, like the other API tests.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerActorId, ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-auth-sessions-api-')), 'auth.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  sessions: typeof import('@/server/handlers/auth/sessions/route')
  revoke: typeof import('@/server/handlers/auth/sessions/revoke/route')
  revokeOthers: typeof import('@/server/handlers/auth/sessions/revoke-others/route')
  persistent: typeof import('@/server/handlers/auth/sessions/persistent/route')
  touch: typeof import('@/server/handlers/auth/sessions/touch/route')
}

let H: Handlers

beforeAll(async () => {
  ME = ownerActorId()
  H = {
    sessions: await import('@/server/handlers/auth/sessions/route'),
    revoke: await import('@/server/handlers/auth/sessions/revoke/route'),
    revokeOthers: await import('@/server/handlers/auth/sessions/revoke-others/route'),
    persistent: await import('@/server/handlers/auth/sessions/persistent/route'),
    touch: await import('@/server/handlers/auth/sessions/touch/route'),
  }
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

let seq = 0
let ME = ''
async function startSession(actorId: string, deviceLabel = 'Chrome on Windows') {
  seq += 1
  const res = await H.sessions.POST(
    Req(
      url('/api/auth/sessions'),
      post({ actorId, kind: 'browser', deviceLabel: `${deviceLabel} ${seq}`, region: 'Cairo' }),
    ),
  )
  expect(res.status).toBe(201)
  return (await readJson(res)) as { id: string; absoluteExpiresAt: string; lastSeenAt: string }
}

describe('start and list', () => {
  it('starts a session with a thirty day absolute expiry', async () => {
    const s = await startSession(ME)
    const span = Date.parse(s.absoluteExpiresAt) - Date.parse(s.lastSeenAt)
    expect(span).toBe(30 * 86_400_000)
  })

  it('lists the sessions of one person with the current one marked by id', async () => {
    const a = await startSession(ME, 'First')
    const b = await startSession(ME, 'Second')
    const body = await readJson(
      await H.sessions.GET(Req(url(`/api/auth/sessions?actorId=${ME}&currentSessionId=${b.id}`))),
    )
    const rows = body.rows as { id: string; current: boolean; state: string }[]
    expect(rows.length).toBeGreaterThanOrEqual(2)
    expect(rows.find((r) => r.id === b.id)?.current).toBe(true)
    expect(rows.find((r) => r.id === a.id)?.current).toBe(false)
    expect([a.id, b.id].every((id) => rows.find((r) => r.id === id)?.state === 'active')).toBe(true)
    expect(body.currentId).toBe(b.id)
  })

  it('never lists another person’s sessions', async () => {
    const res = await H.sessions.GET(Req(url('/api/auth/sessions?actorId=actor-4')))
    expect(res.status).toBe(403)
    expect((await readJson(res)).rows).toBeUndefined()
  })

  it('asks for an actor id', async () => {
    const res = await H.sessions.GET(Req(url('/api/auth/sessions')))
    expect(res.status).toBe(400)
  })
})

describe('revoke', () => {
  it('ends one session and reports the time', async () => {
    const s = await startSession(ME)
    const out = await readJson(
      await H.revoke.POST(
        Req(url('/api/auth/sessions/revoke'), post({ actorId: ME, sessionId: s.id })),
      ),
    )
    expect(out.revokedAt).toBeTruthy()
    const list = await readJson(
      await H.sessions.GET(Req(url(`/api/auth/sessions?actorId=${ME}&currentSessionId=${s.id}`))),
    )
    const row = (list.rows as { id: string; state: string }[]).find((r) => r.id === s.id)!
    expect(row.state).toBe('revoked')
  })

  it('refuses a session that belongs to someone else', async () => {
    const s = await startSession(ME)
    // A claim for another actor is refused at the route before the service runs.
    const res = await H.revoke.POST(
      Req(url('/api/auth/sessions/revoke'), post({ actorId: 'actor-7', sessionId: s.id })),
    )
    expect(res.status).toBe(403)
    const list = await readJson(
      await H.sessions.GET(Req(url(`/api/auth/sessions?actorId=${ME}&currentSessionId=${s.id}`))),
    )
    const row = (list.rows as { id: string; state: string }[]).find((r) => r.id === s.id)!
    expect(row.state).toBe('active')
  })
})

describe('stay signed in', () => {
  it('stores the choice on the session', async () => {
    const s = await startSession(ME)
    const out = await readJson(
      await H.persistent.POST(
        Req(
          url('/api/auth/sessions/persistent'),
          post({ actorId: ME, sessionId: s.id, persistent: true }),
        ),
      ),
    )
    expect(out.persistent).toBe(true)
    expect(out.absoluteExpiresAt).toBe(s.absoluteExpiresAt)
  })
})

describe('per request decision', () => {
  it('lets an active session through and moves its idle clock', async () => {
    const s = await startSession(ME)
    const before = s.lastSeenAt
    const out = await readJson(
      await H.touch.POST(Req(url('/api/auth/sessions/touch'), post({ sessionId: s.id }))),
    )
    expect(out).toEqual({ allow: true, touch: true })
    const list = await readJson(
      await H.sessions.GET(Req(url(`/api/auth/sessions?actorId=${ME}&currentSessionId=${s.id}`))),
    )
    const row = (list.rows as { id: string; lastSeenAt: string }[]).find((r) => r.id === s.id)!
    expect(Date.parse(row.lastSeenAt)).toBeGreaterThanOrEqual(Date.parse(before))
  })

  it('refuses a revoked session and keeps the return path', async () => {
    const s = await startSession(ME)
    await H.revoke.POST(
      Req(url('/api/auth/sessions/revoke'), post({ actorId: ME, sessionId: s.id })),
    )
    const out = await readJson(
      await H.touch.POST(
        Req(url('/api/auth/sessions/touch'), post({ sessionId: s.id, returnPath: '/notes/42' })),
      ),
    )
    expect(out).toEqual({ allow: false, reason: 'revoked', signIn: true, returnPath: '/notes/42' })
  })

  it('says a session it does not know is not usable', async () => {
    const out = await readJson(
      await H.touch.POST(Req(url('/api/auth/sessions/touch'), post({ sessionId: 'ghost' }))),
    )
    expect(out).toMatchObject({ allow: false, signIn: true })
  })
})

// Last on purpose: ending every other session also ends the owner's own login for this file.
describe('revoke others', () => {
  it('ends all others and keeps the current one (the test login ends too)', async () => {
    const keep = await startSession(ME, 'Keep')
    await startSession(ME, 'Other one')
    await startSession(ME, 'Other two')
    const out = await readJson(
      await H.revokeOthers.POST(
        Req(url('/api/auth/sessions/revoke-others'), post({ actorId: ME, keepSessionId: keep.id })),
      ),
    )
    expect((out.revoked as string[]).length).toBeGreaterThanOrEqual(2)
    // The route list needs a live session, and the owner's own login just ended: read the rows
    // from the repo.
    const { listUserSessions } = await import('@learning-hub/db')
    const rows = listUserSessions(ME) as unknown as { id: string; revokedAt?: string | null }[]
    expect(rows.find((r) => r.id === keep.id)?.revokedAt ?? null).toBeNull()
    expect(rows.filter((r) => r.revokedAt).length).toBeGreaterThanOrEqual(2)
  })
})
