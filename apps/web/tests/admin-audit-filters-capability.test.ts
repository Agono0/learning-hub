/**
 * Saved audit filters ask the principal for `audit.read` (#4879).
 *
 * The route's own `reader` check reads the caller's member row and its ROLE capabilities. A key
 * minted by the owner carries the owner's role whatever scopes it was issued with
 * (`packages/core/src/auth/principal.ts:223`), so a key holding only `page:read` listed, saved and
 * deleted saved filters - queries over the whole audit log.
 *
 * The gate now asks the principal, whose capabilities are the key's scopes intersected with the
 * owner's. The `reader` check stays: it is what binds the filter to the caller's own member row.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-audit-filters-')), 'test.db')

const ORIGIN = 'http://localhost'

/** A real key carrying only the scope these cases refuse. No mock: the lookup runs. */
let key: RestrictedKey

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let route: typeof import('@/server/handlers/admin/audit/filters/route')
let workspaceId: string

const asKey = (path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const refusal = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Audit filter refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId, origin: ORIGIN })
  route = await import('@/server/handlers/admin/audit/filters/route')
})

describe('a key without audit.read', () => {
  it('cannot list saved filters', async () => {
    await refusal(await route.GET(asKey(`/api/admin/audit/filters?workspaceId=${workspaceId}`)))
  })

  it('cannot save a filter', async () => {
    await refusal(
      await route.POST(
        asKey('/api/admin/audit/filters', 'POST', {
          workspaceId,
          name: 'probe',
          filter: {},
        }),
      ),
    )
  })

  it('cannot delete a filter', async () => {
    await refusal(
      await route.DELETE(
        asKey(`/api/admin/audit/filters?workspaceId=${workspaceId}&id=filter-fixture`, 'DELETE'),
      ),
    )
  })
})

describe('the owner, whose session holds every capability', () => {
  it('saves and lists a filter', async () => {
    const saved = await route.POST(
      owner.request('/api/admin/audit/filters', {
        method: 'POST',
        json: { workspaceId, name: 'owner filter', filter: { actions: ['member.deactivated'] } },
      }),
    )
    expect(saved.status).toBe(200)
    const listed = await route.GET(
      owner.request(`/api/admin/audit/filters?workspaceId=${workspaceId}`, { method: 'GET' }),
    )
    expect(listed.status).toBe(200)
    const body = (await listed.json()) as { filters: { name: string }[] }
    expect(body.filters.some((f) => f.name === 'owner filter')).toBe(true)
  })
})
