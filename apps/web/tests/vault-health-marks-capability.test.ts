/**
 * The vault health marks ask the capability their effect names, so a key cannot reach them.
 *
 * `requireSeat` answers for a key's OWNER: a key minted for any surface inherited the owner's seat
 * and read and wrote the workspace's marks in the owner's name. Neither verb named a capability, so
 * nothing checked the credential itself.
 *
 * No scope grants `vault.read` or `vault.write` (`packages/core/src/publicapi/scopes.ts`), so a
 * `page:write` key is refused with 403 `capability_missing` while the owner's session is untouched.
 * On main the key reads and writes the marks.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-vault-marks-')), 'vm.db')

let route: typeof import('../src/server/handlers/vault/health/marks/route')
let owner: TestOwner
let key: RestrictedKey

beforeAll(async () => {
  owner = await makeTestOwner()
  key = mintRestrictedKey(owner)
  route = await import('../src/server/handlers/vault/health/marks/route')
})

const ws = () => key.workspaceId

describe('the vault health marks refuse a key', () => {
  it('refuses a key the read', async () => {
    const res = await route.GET(
      new Request(`http://localhost/api/vault/health/marks?workspaceId=${encodeURIComponent(ws())}`, {
        headers: key.headers,
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })

  it('refuses a key the write', async () => {
    const res = await route.POST(
      new Request('http://localhost/api/vault/health/marks', {
        method: 'POST',
        headers: { ...key.headers, 'content-type': 'application/json' },
        body: JSON.stringify({ workspaceId: ws(), groupKey: 'grp-1' }),
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })

  it('lets the owner session read the marks', async () => {
    const res = await route.GET(
      owner.request(`/api/vault/health/marks?workspaceId=${encodeURIComponent(ws())}`),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { marks: unknown[] }).marks).toEqual([])
  })
})
