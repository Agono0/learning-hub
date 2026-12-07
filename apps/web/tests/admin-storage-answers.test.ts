/**
 * GET /api/admin/storage answers for the owner: 200 for a workspace that has a page-workspace row,
 * and a 404 (not a 500) for an id that has none. The page read throws a PageError for the second
 * case, and the route used to let it through as an internal error. A key that does not hold
 * `audit.read` is refused before either read happens.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders, makeTestOwner } from './helpers/principal'
import { mintRestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-admin-storage-')), 'a.db')

let GET: (req: Request) => Promise<Response>
let pageWorkspaceId: string
let tenantId: string
let keyHeaders: Record<string, string>

const call = (workspaceId: string, headers: Record<string, string>) =>
  GET(new Request(`http://localhost/api/admin/storage?workspaceId=${workspaceId}`, { headers }))

beforeAll(async () => {
  const owner = await makeTestOwner()
  const store = await import('@learning-hub/db')
  const { createPageWorkspace } = await import('@learning-hub/db/repos/workspaces')
  pageWorkspaceId = createPageWorkspace('Fixture page workspace').id
  tenantId = store.createWorkspace({
    name: 'Tenant only',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  keyHeaders = mintRestrictedKey(owner, { workspaceId: tenantId }).headers
  GET = (await import('../src/server/handlers/admin/storage/route')).GET
})

describe('admin storage', () => {
  it('answers the owner for a workspace with a page-workspace row', async () => {
    const res = await call(pageWorkspaceId, ownerHeaders())
    expect(res.status).toBe(200)
    expect(((await res.json()) as { workspaceId: string }).workspaceId).toBe(pageWorkspaceId)
  })

  it('answers 404, not 500, for a workspace that has no page-workspace row', async () => {
    expect((await call(tenantId, ownerHeaders())).status).toBe(404)
  })

  it('refuses a key that does not hold audit.read', async () => {
    expect((await call(tenantId, keyHeaders)).status).toBe(403)
  })
})
