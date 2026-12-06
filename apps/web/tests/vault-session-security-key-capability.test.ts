/**
 * A key is refused on the vault, the sign-in sessions and quarantine.
 *
 * The vault is the user's own secret store, a session is the user's own sign-in, and quarantine is
 * a staff decision: none of them is workspace content, so none of them may answer a key. The three
 * capabilities are held by the built-in roles (`vault.read`, `vault.write` and `session.manage` by
 * every role, `security.staff` by admin and the owner) and no scope in `SCOPE_CAPABILITIES`
 * translates to any of them, so a key minted for `page:read` holds none of them and is refused.
 *
 * The refusal is proven against the real handler with a real key, not read off the generated
 * policy: a capability that exists only as a row in `key-route-policy.json` protects nothing.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-vault-key-')), 'test.db')

const ORIGIN = 'http://localhost'

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let key: RestrictedKey
let workspaceId: string

const refusal = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Vault key refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  // page:read grants content.read and capture.read, and nothing in the vault, session or staff set.
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId, origin: ORIGIN, label: 'vault' })
})

const asKey = (path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

describe('a key without the vault, session or staff capabilities', () => {
  it('cannot read the vault log policy', async () => {
    const route = await import('@/server/handlers/vault/log-policy/route')
    await refusal(await route.GET(asKey(`/api/vault/log-policy?workspaceId=${workspaceId}`)))
  })

  it('cannot write to the vault', async () => {
    const route = await import('@/server/handlers/vault/shred/route')
    await refusal(await route.POST(asKey('/api/vault/shred', 'POST', { scope: 'server' })))
  })

  it('cannot list the sign-in sessions', async () => {
    const route = await import('@/server/handlers/sessions/route')
    await refusal(await route.GET(asKey(`/api/sessions?workspaceId=${workspaceId}`)))
  })

  it('cannot drain the quarantine queue', async () => {
    const route = await import('@/server/handlers/security/quarantine/queue/route')
    await refusal(
      await route.POST(asKey('/api/security/quarantine/queue', 'POST', { workspaceId, limit: 1 })),
    )
  })
})
