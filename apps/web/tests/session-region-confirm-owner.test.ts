/**
 * POST /api/auth/session-region/confirm — the challenge id is a claim. A caller answers a check only
 * when the session the check belongs to is the caller's own; the sibling report route checks the
 * session it is handed, and this one is handed a challenge, so the session comes from the row.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-region-confirm-')), 'r.db')

const ORIGIN = 'http://localhost:3000'
const NOW = '2026-06-30T12:00:00.000Z'
const MIN = 60_000
const at = (msAgo: number) => new Date(Date.parse(NOW) - msAgo).toISOString()

const cairo = { country: 'Egypt', city: 'Cairo', lat: 30.04, lon: 31.24 }
const london = { country: 'United Kingdom', city: 'London', lat: 51.51, lon: -0.13 }

type Handlers = { confirm: typeof import('@/server/handlers/auth/session-region/confirm/route') }
let H: Handlers
let owner: TestOwner
let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  H = { confirm: await import('@/server/handlers/auth/session-region/confirm/route') }
})

/** A session that belongs to somebody else, with a check waiting for an answer. */
function otherSessionsChallenge(id: string): string {
  db.startSession(
    { id, actorId: 'somebody-else', kind: 'browser', deviceLabel: 'probe' },
    { db: db.getDb(), now: at(-40 * MIN) },
  )
  db.noteSessionRegion({ sessionId: id, ...cairo }, { db: db.getDb(), now: at(-30 * MIN) })
  const raised = db.noteSessionRegion(
    { sessionId: id, ...london },
    { db: db.getDb(), now: at(-20 * MIN) },
  ).challenge
  if (!raised) throw new Error('the fixture did not raise a check')
  return raised.id
}

describe('answering a region check', () => {
  it("refuses a check that belongs to somebody else's session", async () => {
    const challengeId = otherSessionsChallenge('sess-somebody-else')
    const res = await H.confirm.POST(
      owner.request('/api/auth/session-region/confirm', {
        method: 'POST',
        json: { challengeId, outcome: 'confirmed' },
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'actor_mismatch' })
  })

  it('answers a check on a session the caller holds, and ends that session when refused', async () => {
    const id = 'sess-own'
    db.startSession(
      { id, actorId: owner.actorId, kind: 'browser', deviceLabel: 'probe' },
      { db: db.getDb(), now: at(-40 * MIN) },
    )
    db.noteSessionRegion({ sessionId: id, ...cairo }, { db: db.getDb(), now: at(-30 * MIN) })
    // Raised on the real clock, not the fixture's fixed NOW: a check may wait a quarter hour, and
    // this one is answered immediately.
    const raised = db.noteSessionRegion(
      { sessionId: id, ...london },
      { db: db.getDb(), now: new Date(Date.now() - 2 * MIN).toISOString() },
    ).challenge
    if (!raised) throw new Error('the fixture did not raise a check')

    const res = await H.confirm.POST(
      owner.request('/api/auth/session-region/confirm', {
        method: 'POST',
        json: { challengeId: raised.id, outcome: 'failed' },
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ sessionEnds: true, revokedReason: 'suspicious' })
    expect(db.getSession(id, { db: db.getDb() })).toMatchObject({ revokedReason: 'suspicious' })
  })

  it('refuses a check that stopped waiting twenty minutes ago, and leaves the session alone', async () => {
    const id = 'sess-stale'
    db.startSession(
      { id, actorId: owner.actorId, kind: 'browser', deviceLabel: 'probe' },
      { db: db.getDb(), now: at(-40 * MIN) },
    )
    db.noteSessionRegion({ sessionId: id, ...cairo }, { db: db.getDb(), now: at(-30 * MIN) })
    // The row stays `pending` past the quarter hour `challengeState()` allows, so the clock is what
    // has to refuse it. `failed` would otherwise end the session a screen had stopped asking about.
    const raised = db.noteSessionRegion(
      { sessionId: id, ...london },
      { db: db.getDb(), now: new Date(Date.now() - 20 * MIN).toISOString() },
    ).challenge
    if (!raised) throw new Error('the fixture did not raise a check')

    const res = await H.confirm.POST(
      owner.request('/api/auth/session-region/confirm', {
        method: 'POST',
        json: { challengeId: raised.id, outcome: 'failed' },
      }),
    )
    expect(res.status).toBe(400)
    const body = (await res.json()) as { error: string }
    expect(body.error).toMatch(/expired/)
    expect(db.getRegionChallenge(raised.id)!.state).toBe('expired')
    expect(db.getSession(id, { db: db.getDb() })).not.toBeNull()
  })
})
