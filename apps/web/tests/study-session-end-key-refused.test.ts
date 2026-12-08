/**
 * POST /api/study-sessions/[id]/end asks `study.state`, which no key can hold.
 *
 * Ending a session writes the learner's own study state - work minutes, cards done, intervals
 * completed - and it asked `content.edit`, which `page:write` carries: a key minted for a page could
 * close a study session and write those numbers into it. `study_sessions` has no owner column, so
 * the capability is the whole gate; `study.state` is the one that names what the write is, and
 * `packages/core/src/publicapi/scopes.ts` maps no scope to it, so every key is refused.
 *
 * The key is minted for real (`mintRestrictedKey`) with `page:write`, the scope that used to reach
 * this route, so the refusal is the route refusing a credential the app issued. The owner's session
 * is the control: it still ends the session, which is what keeps this from being a lockout.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import * as studySessionsRepo from '@learning-hub/db/repos/study-sessions'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-session-end-key-')), 'e.db')

const ORIGIN = 'http://localhost'

let ROUTE: typeof import('../src/server/handlers/study-sessions/[id]/end/route')
let owner: TestOwner
let key: RestrictedKey
let openId: string

const ENDED = { workMinutes: 25, cardsDone: 12, intervalCount: 3 }

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

/** A POST carrying the key's own headers, which is the only credential the request has. */
const endWithKey = (id: string) =>
  ROUTE.POST(
    new Request(new URL(`/api/study-sessions/${id}/end`, ORIGIN), {
      method: 'POST',
      headers: { ...key.headers, 'content-type': 'application/json' },
      body: JSON.stringify(ENDED),
    }),
    ctx(id),
  )

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  key = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
  ROUTE = await import('../src/server/handlers/study-sessions/[id]/end/route')
  openId = studySessionsRepo.startSession({
    blockId: 'blk-key',
    courseId: 2,
    deckId: 5,
    minutes: 40,
  }).id
})

describe('a key on the end of a session', () => {
  it('is refused for want of study.state, which no scope grants', async () => {
    const res = await endWithKey(openId)
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string; detail?: { code?: string } }
    expect(body.code ?? body.detail?.code).toBe('capability_missing')
  })

  it('leaves the session open and its numbers unwritten', () => {
    const session = studySessionsRepo.getSession(openId)
    expect(session?.endedAt).toBeNull()
    // `minutes` starts at 0 on the row; nothing the key sent was written into it.
    expect(session?.minutes).toBe(0)
  })
})

describe('the owner session', () => {
  it('still ends the session and records the numbers', async () => {
    const res = await ROUTE.POST(
      owner.request(`/api/study-sessions/${openId}/end`, { method: 'POST', json: ENDED }),
      ctx(openId),
    )
    expect(res.status).toBe(200)
    const session = studySessionsRepo.getSession(openId)
    expect(session?.endedAt).toBeTruthy()
    expect(session?.minutes).toBe(25)
    expect(session?.cardsDone).toBe(12)
  })
})
