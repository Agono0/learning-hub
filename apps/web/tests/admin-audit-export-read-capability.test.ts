/**
 * The audit log export asks the principal for `audit.read` (#4878).
 *
 * The route resolved the caller's member row and handed it to the repo, whose check reads that
 * member's ROLE. A key minted by the owner carries the owner's role whatever scopes it was issued
 * with (`packages/core/src/auth/principal.ts:223`), so a key holding only `page:read` exported the
 * whole audit log - every actor, action, target and before/after value in the range.
 *
 * The gate now asks the principal, whose capabilities are the key's scopes intersected with the
 * owner's, so a scoped key is refused on its own scopes rather than the owner's role. The repo's
 * role check stays: it decides the shape of the answer for a caller who does hold the capability.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-audit-export-')), 'test.db')

const ORIGIN = 'http://localhost'

/** A real key carrying only the scope this case refuses. No mock: the lookup runs. */
let key: RestrictedKey

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let route: typeof import('@/server/handlers/admin/audit/export/route')
let workspaceId: string

const asKey = (path: string) => new Request(new URL(path, ORIGIN), { method: 'GET', headers: key.headers })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Audit export refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId, origin: ORIGIN })
  route = await import('@/server/handlers/admin/audit/export/route')
})

describe('a key without audit.read', () => {
  it('cannot export the audit log', async () => {
    const res = await route.GET(asKey(`/api/admin/audit/export?workspaceId=${workspaceId}`))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })
})

describe('the owner, whose session holds every capability', () => {
  it('exports the audit log as CSV', async () => {
    const res = await route.GET(
      owner.request(`/api/admin/audit/export?workspaceId=${workspaceId}`, { method: 'GET' }),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/csv')
  })
})
