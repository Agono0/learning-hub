/**
 * The workspace settings surface asks the principal for `settings.workspace` (#4881).
 *
 * GET was guarded by membership alone (`requireWorkspaceMember`), which a key minted by the owner
 * satisfies, and PATCH leaned on `setWorkspaceSetting`, whose `requireCapability` reads the caller's
 * member row and that row's ROLE. A key carries the owner's role whatever scopes it was issued with
 * (`packages/core/src/auth/principal.ts:223`), so a key holding only `page:read` read the settings
 * registry with the workspace's current values and wrote a setting.
 *
 * The gate now asks the principal, whose capabilities are the key's scopes intersected with the
 * owner's. The membership and member-row checks stay where they were.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-settings-')), 'test.db')

const ORIGIN = 'http://localhost'

/** A real key carrying only the scope these cases refuse. No mock: the lookup runs. */
let key: RestrictedKey

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let route: typeof import('@/server/handlers/admin/settings/route')
let workspaceId: string

const asKey = (path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const settingRow = () =>
  store
    .getDb()
    .select()
    .from(store.workspaceSettings)
    .all()
    .find((row) => row.workspaceId === workspaceId && row.key === 'defaultLanguage')

const refusal = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Settings refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId, origin: ORIGIN })
  route = await import('@/server/handlers/admin/settings/route')
})

describe('a key without settings.workspace', () => {
  it('cannot read the settings', async () => {
    await refusal(await route.GET(asKey(`/api/admin/settings?workspaceId=${workspaceId}`)))
  })

  it('cannot write a setting, and the stored value is unchanged', async () => {
    const before = settingRow()?.value
    await refusal(
      await route.PATCH(
        asKey('/api/admin/settings', 'PATCH', {
          workspaceId,
          key: 'defaultLanguage',
          value: 'ar',
        }),
      ),
    )
    expect(settingRow()?.value).toBe(before)
  })
})

describe('the owner, whose session holds every capability', () => {
  it('writes a setting', async () => {
    const res = await route.PATCH(
      owner.request('/api/admin/settings', {
        method: 'PATCH',
        json: { workspaceId, key: 'defaultLanguage', value: 'ar' },
      }),
    )
    expect(res.status).toBe(200)
    expect(settingRow()?.value).toBe('ar')
  })
})
