/**
 * A `sessionId` in a request is a claim, and these routes now check it.
 *
 * The session routes that take an `actorId` bind it with `assertClaim`. The three that take a
 * `sessionId` instead did not: a signed-in caller could record a step-up proof for any session id,
 * write a location into any session's region history, and keep any session's idle clock moving.
 * The first two are security facts a gate reads later - the step-up gate and the
 * unfamiliar-location challenge - so a caller that does not hold the session was able to forge
 * them.
 *
 * The refusal half is first, then the same calls against the caller's own session, so the test
 * says the gate is the session's owner and not the route.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-session-claim-')), 'api.db')

const ORIGIN = 'http://localhost:3000'
const OTHER_ACTOR = 'actor_someone_else'

let dbm: typeof import('@learning-hub/db')
let stepUp: typeof import('@/server/handlers/auth/step-up/route')
let touch: typeof import('@/server/handlers/auth/sessions/touch/route')
let region: typeof import('@/server/handlers/auth/session-region/route')
let owner: TestOwner
let ownSessionId: string
let foreignSessionId: string

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  stepUp = await import('@/server/handlers/auth/step-up/route')
  touch = await import('@/server/handlers/auth/sessions/touch/route')
  region = await import('@/server/handlers/auth/session-region/route')
  owner = await makeTestOwner({ origin: ORIGIN })
  ownSessionId = dbm.listUserSessions(owner.actorId)[0]!.id
  // A second person on the same install: the row exists, and it is not the caller's.
  foreignSessionId = dbm.startSession({
    actorId: OTHER_ACTOR,
    kind: 'browser',
    deviceLabel: 'someone else',
  }).id
})

const refusedForeign = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'actor_mismatch' })
}

describe("another actor's session", () => {
  it('does not take a step-up proof', async () => {
    const res = await stepUp.POST(
      owner.request('/api/auth/step-up', {
        method: 'POST',
        json: {
          sessionId: foreignSessionId,
          action: 'data.export',
          method: 'password',
          outcome: 'success',
        },
      }),
    )
    await refusedForeign(res)
    // The proof is what the gate reads, so a refused call must leave it unproven.
    expect(dbm.checkStepUp({ sessionId: foreignSessionId, action: 'data.export' }).allowed).toBe(
      false,
    )
  })

  it('does not report whether a step-up proof stands', async () => {
    const res = await stepUp.GET(
      owner.request(`/api/auth/step-up?sessionId=${foreignSessionId}&action=data.export`),
    )
    await refusedForeign(res)
  })

  it('does not move its idle clock', async () => {
    const before = dbm.getSession(foreignSessionId)!.lastSeenAt
    const res = await touch.POST(
      owner.request('/api/auth/sessions/touch', {
        method: 'POST',
        json: { sessionId: foreignSessionId },
      }),
    )
    await refusedForeign(res)
    expect(dbm.getSession(foreignSessionId)!.lastSeenAt).toBe(before)
  })

  it('does not take a location report', async () => {
    const res = await region.POST(
      owner.request('/api/auth/session-region', {
        method: 'POST',
        json: { sessionId: foreignSessionId, country: 'EG', lat: 30.04, lon: 31.23 },
      }),
    )
    await refusedForeign(res)
    expect(dbm.getSessionRegion(foreignSessionId)).toBeNull()
  })

  it('does not report where it last ran', async () => {
    const res = await region.GET(
      owner.request(`/api/auth/session-region?sessionId=${foreignSessionId}`),
    )
    await refusedForeign(res)
  })
})

describe("the caller's own session", () => {
  it('does not take a proof without a password, and says which step is missing', async () => {
    const res = await stepUp.POST(
      owner.request('/api/auth/step-up', {
        method: 'POST',
        json: {
          sessionId: ownSessionId,
          action: 'data.export',
          method: 'password',
        },
      }),
    )
    // Ownership is not the reason here: this is the caller's own session. The body carried no
    // password, so the route answers with the setup step rather than a wrong-password attempt, and
    // records nothing - the proof is what the gate reads, so a refused call must leave it unproven.
    expect(res.status).toBe(422)
    expect(await res.json()).toMatchObject({ code: 'stepup.password_required' })
    expect(dbm.checkStepUp({ sessionId: ownSessionId, action: 'data.export' }).allowed).toBe(false)
  })

  it('moves its own idle clock', async () => {
    const res = await touch.POST(
      owner.request('/api/auth/sessions/touch', {
        method: 'POST',
        json: { sessionId: ownSessionId },
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ allow: true })
  })

  it('records its own region', async () => {
    const res = await region.POST(
      owner.request('/api/auth/session-region', {
        method: 'POST',
        json: { sessionId: ownSessionId, country: 'EG', lat: 30.04, lon: 31.23 },
      }),
    )
    expect(res.status).toBe(200)
    expect(dbm.getSessionRegion(ownSessionId)).not.toBeNull()
  })
})

describe('a session id that matches no row', () => {
  it('keeps the answer it had, rather than becoming a probe for which ids exist', async () => {
    const res = await stepUp.GET(
      owner.request(`/api/auth/step-up?sessionId=no_such_session&action=data.export`),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ required: true, allowed: false, reason: 'no_proof' })
  })
})
