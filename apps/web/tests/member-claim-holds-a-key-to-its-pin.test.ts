/**
 * A member claim on a key: the pin answers before the member row does.
 *
 * `assertMemberClaim` proves the `actorId` a workspace-admin body carries is the person linked to
 * that member row. That is a statement about identity in the workspace the body names, and for a
 * session it is the whole of it. A key is different: it is pinned to one workspace, and a claim that
 * names another one is a request to act somewhere the key has no reach.
 *
 * `readJson` already holds a key to its pin for the body it parses, so a route that parses its body
 * that way was never open. The first two cases below call the claim directly - the way a route that
 * parses its body some other way would reach it - so they fail if that check is removed rather than
 * passing on the strength of `readJson`.
 *
 * The last case is the route no key-pin suite has ever touched: `key-pin-twelve-routes.test.ts`
 * covers delete-empty, join-switch, invites/revoke, invites/resend and slug, and `invites/extend`
 * appears in neither key-pin file. It holds the same line end to end, on a real key and a real
 * request.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api'
import { assertMemberClaim, type Principal } from '@/lib/auth'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-claim-pin-')), 'c.db')

const ORIGIN = 'http://localhost'

/** The principal a bearer key resolves to: an actor, a pin, and no session. */
const keyPinnedTo = (workspaceId: string) =>
  ({
    actorId: 'actor-owner',
    via: 'api_key',
    workspaceId,
    capabilities: ['*'],
    isOwner: false,
  }) as unknown as Principal

function refusal(run: () => void): ApiError {
  try {
    run()
  } catch (error) {
    return error as ApiError
  }
  throw new Error('expected a refusal')
}

describe('a member claim made by a key', () => {
  it('refuses a key pinned to one workspace that names another', () => {
    const error = refusal(() => assertMemberClaim(keyPinnedTo('ws-pinned'), 'ws-other', 'member-1'))
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(403)
    expect(error.code).toBe('wrong_workspace')
  })

  it('refuses it even when the claim names no member at all', () => {
    const error = refusal(() => assertMemberClaim(keyPinnedTo('ws-pinned'), 'ws-other', null))
    expect(error.code).toBe('wrong_workspace')
  })
})

describe('the one invite route with no key-pin case', () => {
  let owner: TestOwner
  let key: RestrictedKey
  let other: string
  let EXTEND: typeof import('@/server/handlers/workspaces/invites/extend/route')

  beforeAll(async () => {
    owner = await makeTestOwner({ origin: ORIGIN })
    key = mintRestrictedKey(owner, { scopes: ['page:write'] })
    other = mintRestrictedKey(owner, { scopes: ['page:write'] }).workspaceId
    EXTEND = await import('@/server/handlers/workspaces/invites/extend/route')
  })

  it('refuses a key pinned elsewhere that names another workspace', async () => {
    const res = await EXTEND.POST(
      new Request(new URL('/api/workspaces/invites/extend', ORIGIN), {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...key.headers },
        body: JSON.stringify({ workspaceId: other, actorId: 'member-1', inviteId: 'invite-1' }),
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('wrong_workspace')
  })
})
