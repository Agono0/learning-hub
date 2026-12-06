/**
 * The region confirm answers only the caller's own check, and only while it is still waiting (#5040).
 *
 * The route takes a `challengeId`, so unlike the four routes in this family that take a `sessionId`
 * it never bound the id to the caller - and it is the one that writes the answer to the
 * unfamiliar-location question. The second half is the clock: `resolveRegionChallenge` refused only
 * a row that was no longer `pending`, so a check older than the quarter hour `challengeState()`
 * allows could still be answered, and `failed` ends a session.
 *
 * Every request is real: the owner's session cookie, challenges raised by `noteSessionRegion`
 * against a temp database, the real handler. Another actor's session stands in for a second person
 * on the install. `getSession` answers null for a session that has ended, so it is also how the
 * test says a refused answer left the other session alive.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-region-confirm-')), 'c.db')

const OTHER_ACTOR = 'actor_someone_else'

let dbm: typeof import('@learning-hub/db')
let confirm: typeof import('@/server/handlers/auth/session-region/confirm/route')
let regions: typeof import('@learning-hub/db/repos/session-regions')
let owner: TestOwner
let foreignSessionId = ''
let foreignChallengeId = ''
let ownChallengeId = ''
let expiredChallengeId = ''

/** Report two distant regions for a session, which is what raises one check. */
const raise = (sessionId: string, now?: string) => {
  const opts = now ? { now } : {}
  regions.noteSessionRegion({ sessionId, country: 'Egypt', lat: 30.04, lon: 31.24 }, opts)
  const out = regions.noteSessionRegion(
    { sessionId, country: 'Japan', lat: 35.68, lon: 139.69 },
    opts,
  )
  return out.challenge!
}

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  confirm = await import('@/server/handlers/auth/session-region/confirm/route')
  regions = await import('@learning-hub/db/repos/session-regions')
  owner = await makeTestOwner()

  const ownSessionId = dbm.listUserSessions(owner.actorId)[0]!.id
  // A second person on the same install: the row exists, and it is not the caller's.
  foreignSessionId = dbm.startSession({
    actorId: OTHER_ACTOR,
    kind: 'browser',
    deviceLabel: 'someone else',
  }).id
  // A third session of the caller's own, so the expired check cannot be expired by a newer one.
  const thirdSessionId = dbm.startSession({
    actorId: owner.actorId,
    kind: 'browser',
    deviceLabel: 'owner, second device',
  }).id

  foreignChallengeId = raise(foreignSessionId).id
  ownChallengeId = raise(ownSessionId).id
  const twentyMinutesAgo = new Date(Date.now() - 20 * 60 * 1000).toISOString()
  expiredChallengeId = raise(thirdSessionId, twentyMinutesAgo).id
})

describe('POST /api/auth/session-region/confirm', () => {
  it("does not answer another actor's check", async () => {
    const res = await confirm.POST(
      owner.request('/api/auth/session-region/confirm', {
        method: 'POST',
        json: { challengeId: foreignChallengeId, outcome: 'failed' },
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'actor_mismatch' })
    // A refused answer must leave the question open: `failed` would have ended that session.
    expect(regions.getRegionChallenge(foreignChallengeId)!.state).toBe('pending')
    expect(dbm.getSession(foreignSessionId)).not.toBeNull()
  })

  it("answers the caller's own check", async () => {
    const res = await confirm.POST(
      owner.request('/api/auth/session-region/confirm', {
        method: 'POST',
        json: { challengeId: ownChallengeId, outcome: 'confirmed' },
      }),
    )
    expect(res.status).toBe(200)
    expect((await res.json()) as { challenge: { state: string } }).toMatchObject({
      challenge: { state: 'confirmed' },
    })
  })

  it('refuses a check that stopped waiting twenty minutes ago', async () => {
    const res = await confirm.POST(
      owner.request('/api/auth/session-region/confirm', {
        method: 'POST',
        json: { challengeId: expiredChallengeId, outcome: 'failed' },
      }),
    )
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: string }).error).toMatch(/expired/)
    expect(regions.getRegionChallenge(expiredChallengeId)!.state).toBe('expired')
  })
})
