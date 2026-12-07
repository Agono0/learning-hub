/**
 * POST /api/curriculum/submissions is a session and nothing else (#3196, AG's call on #4922).
 *
 * The route asked for `study.state`, and no scope in the scope map translates to that capability, so
 * a key was refused only because the mapping is absent. Add one entry to the map and every key
 * carrying that scope could hand work in as the owner, with no code change on this route and nothing
 * to fail. The refusal is explicit now, and it happens before the body is read.
 *
 * There is no scope to drive this with: the map has no entry that grants `study.state`, which is the
 * finding. The key is minted for real (`mintRestrictedKey`) with the broadest default scope, so the
 * route is refusing a credential the app issued, not a stub standing in for authentication.
 *
 * The write is wrapped so the suite can assert it never ran. A 403 alone would pass on a route that
 * refused the key after creating the submission.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sub-session-')), 'r.db')

// Wrapped, not replaced: the route imports this deep module, so the spy is the one it calls, and
// the owner's request below still reaches the real function and its real answer.
vi.mock('@learning-hub/db/repos/submissions', async (orig) => {
  const actual = await orig<typeof import('@learning-hub/db/repos/submissions')>()
  return { ...actual, createSubmission: vi.fn(actual.createSubmission) }
})

let R: typeof import('../src/server/handlers/curriculum/submissions/route')
let subs: typeof import('@learning-hub/db/repos/submissions')
let owner: TestOwner
let key: RestrictedKey

beforeAll(async () => {
  owner = await makeTestOwner()
  key = mintRestrictedKey(owner, { scopes: ['page:write'] })
  subs = await import('@learning-hub/db/repos/submissions')
  R = await import('../src/server/handlers/curriculum/submissions/route')
})

beforeEach(() => {
  vi.mocked(subs.createSubmission).mockClear()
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
    expect(subs.createSubmission).not.toHaveBeenCalled()
  })

  it('does not refuse the owner’s own session the same way', async () => {
    const res = await R.POST(
      owner.request('/api/curriculum/submissions', { method: 'POST', json: BODY }),
    )
    // The assignment does not exist, so this answers a body-level refusal; what matters is that the
    // session is not turned away at the door and that the write is reached.
    expect(await errorCode(res)).not.toBe('session_required')
    expect(subs.createSubmission).toHaveBeenCalledTimes(1)
  })
})
