/**
 * POST /api/curriculum/submissions is session-only (#3196, AG's call on #4922).
 *
 * The route asked for `study.state`, and no scope in the scope map translates to that capability, so
 * a key was refused only because the mapping is absent. Add one entry to the map and every key
 * carrying that scope could hand work in as the owner, with no code change on this route and nothing
 * to fail. The refusal is explicit here instead: a key is answered 403 `session_required` before the
 * body is read.
 *
 * The key is minted for real (`mintRestrictedKey`), so this is the route refusing a credential the
 * app issued, not a stub standing in for authentication.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sub-session-')), 'r.db')

let R: typeof import('../src/server/handlers/curriculum/submissions/route')
let owner: TestOwner
let key: RestrictedKey

beforeAll(async () => {
  owner = await makeTestOwner()
  key = mintRestrictedKey(owner, { scopes: ['page:write'] })
  R = await import('../src/server/handlers/curriculum/submissions/route')
})

const BODY = { action: 'submit', assignmentId: 1, text: 'My answer' }

const errorCode = async (res: Response): Promise<string | undefined> => {
  const body = (await res.json()) as { code?: string; error?: { code?: string } }
  return body.code ?? body.error?.code
}

describe('handing work in', () => {
  it('refuses a key outright, whatever scopes it holds', async () => {
    const res = await R.POST(
      new Request('http://localhost:3000/api/curriculum/submissions', {
        method: 'POST',
        headers: { ...key.headers, 'content-type': 'application/json' },
        body: JSON.stringify(BODY),
      }),
    )
    expect(res.status).toBe(403)
    expect(await errorCode(res)).toBe('session_required')
  })

  it('does not refuse the owner’s own session the same way', async () => {
    const res = await R.POST(
      owner.request('/api/curriculum/submissions', { method: 'POST', json: BODY }),
    )
    // The assignment does not exist, so this answers a body-level refusal; what matters is that the
    // session is not turned away at the door.
    expect(await errorCode(res)).not.toBe('session_required')
  })
})
