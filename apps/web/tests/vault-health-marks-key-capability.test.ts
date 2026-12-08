/**
 * The vault health marks ask the vault capability beside the seat, so an owner-minted key is refused
 * both verbs (#5535).
 *
 * Both handlers resolved the caller and then called `requireSeat` (`requireWorkspaceMember`), which
 * answers for a key's OWNER: a key minted for any surface read and wrote a workspace's health marks
 * in its owner's name. The seat check is not a check on the credential, so `requireKeyHolds` now sits
 * next to it - `vault.read` on the GET, `vault.write` on the POST - and no scope in
 * `SCOPE_CAPABILITIES` grants either, so no key reaches the route however it was minted.
 *
 * The biting cases are an owner-minted key (a real key whose principal IS the owner, which is the
 * key the seat check used to answer for) on both verbs; the owner's own session does the same read
 * and write, so the refusal is about the key and not about a route that refuses everyone.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-vault-health-marks-')), 'test.db')

const ORIGIN = 'http://localhost:3000'
const GROUP = 'group-1'

let MARKS: typeof import('@/server/handlers/vault/health/marks/route')
let owner: TestOwner
let key: RestrictedKey

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  MARKS = await import('@/server/handlers/vault/health/marks/route')
  // `page:write` is the broadest content scope; the point is that no scope grants vault.read or
  // vault.write, so the key is refused whatever it carries.
  key = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
})

describe('no scope grants the vault capabilities', () => {
  it('leaves vault.read and vault.write out of every scope it can mint', () => {
    expect(capabilitiesForScopes(['page:write'])).not.toContain('vault.read')
    expect(capabilitiesForScopes(['page:write'])).not.toContain('vault.write')
  })
})

describe('an owner-minted key cannot reach the health marks', () => {
  it('is refused the read with capability_missing', async () => {
    const res = await MARKS.GET(
      new Request(`${ORIGIN}/api/vault/health/marks?workspaceId=${key.workspaceId}`, {
        method: 'GET',
        headers: key.headers,
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })

  it('is refused the write with capability_missing', async () => {
    const res = await MARKS.POST(
      new Request(`${ORIGIN}/api/vault/health/marks`, {
        method: 'POST',
        headers: { ...key.headers, 'content-type': 'application/json' },
        body: JSON.stringify({ workspaceId: key.workspaceId, groupKey: GROUP, itemIds: ['a'] }),
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })
})

describe("the owner's session does both, so the refusal is the key", () => {
  it('writes a mark group', async () => {
    const res = await MARKS.POST(
      owner.request('/api/vault/health/marks', {
        method: 'POST',
        json: { workspaceId: key.workspaceId, groupKey: GROUP, itemIds: ['a', 'b'] },
      }),
    )
    expect(res.status).toBe(200)
  })

  it('reads the marks back', async () => {
    const res = await MARKS.GET(
      owner.request(`/api/vault/health/marks?workspaceId=${key.workspaceId}`, { method: 'GET' }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toHaveProperty('marks')
  })
})
