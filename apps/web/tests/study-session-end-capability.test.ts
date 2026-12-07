/**
 * Ending a study session asks `study.state`, not `content.edit`.
 *
 * The route writes the learner's own study state - work minutes, cards done, intervals completed.
 * `study.state` is a capability no scope grants (`packages/core/src/publicapi/scopes.ts`), so no API
 * key reaches a session at all; `study_sessions` has no owner column, so this capability is the
 * whole gate.
 *
 * The refusal half uses a real key carrying `page:write`, which holds content capabilities and no
 * study one, so the route must answer 403 `capability_missing`. The positive half then ends a
 * session with the owner's own session, which holds `*`, so the gate is shown to be the credential
 * and not the route.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-study-end-gate-')), 'ss.db')

let list: typeof import('../src/server/handlers/study-sessions/route')
let end: typeof import('../src/server/handlers/study-sessions/[id]/end/route')
let owner: TestOwner
let key: RestrictedKey

beforeAll(async () => {
  owner = makeTestOwner()
  key = mintRestrictedKey(owner)
  list = await import('../src/server/handlers/study-sessions/route')
  end = await import('../src/server/handlers/study-sessions/[id]/end/route')
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const ended = { workMinutes: 12, cardsDone: 4, intervalCount: 2 }

describe('POST /api/study-sessions/[id]/end', () => {
  it('refuses a key that carries content capabilities', async () => {
    const res = await end.POST(
      new Request('http://localhost/api/study-sessions/ss-1/end', {
        method: 'POST',
        headers: { ...key.headers, 'content-type': 'application/json' },
        body: JSON.stringify(ended),
      }),
      ctx('ss-1'),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })

  it('ends the session for the owner, whose session holds the capability', async () => {
    const started = await list.POST(
      owner.request('/api/study-sessions', {
        method: 'POST',
        json: { block: { id: 'blk-gate', remainingMinutes: 30 }, cardCount: 5 },
      }),
    )
    expect(started.status).toBe(201)
    const { session } = (await started.json()) as { session: { id: string } }
    const res = await end.POST(
      owner.request(`/api/study-sessions/${session.id}/end`, { method: 'POST', json: ended }),
      ctx(session.id),
    )
    expect(res.status).toBe(200)
  })
})
