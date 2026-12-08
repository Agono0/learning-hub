/**
 * GET /api/admin/storage answers for the owner: 200 for a workspace that has a page-workspace row,
 * and a 404 (not a 500) for an id that has none. The page read throws a PageError for the second
 * case, and the route used to let it through as an internal error. A key that does not hold
 * `audit.read` is refused before either read happens.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { chmodSync, mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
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

  it('refuses rather than reporting zero bytes when the restore points cannot be read', async () => {
    // The directory is there and cannot be opened, which is not the same fact as "no restore points
    // yet": zero bytes is a value this workspace really can have, so the read must not invent it
    // (#7983).
    //
    // This case needs a filesystem that honours mode bits. As root, `chmod 000` does not stop the
    // read, the route answers 200, and this test fails loudly rather than passing silently - which is
    // the only acceptable direction. If it ever has to run as root, replace the chmod with a fake
    // `nodeFs()` that throws `EACCES`; do not delete the case, because the refusal is the behaviour
    // the route exists to have.
    const dir = join(
      dirname(process.env.LEARNING_HUB_DB as string),
      'workspace-restore-points',
      pageWorkspaceId,
    )
    mkdirSync(dir, { recursive: true })
    chmodSync(dir, 0o000)
    try {
      const res = await call(pageWorkspaceId, ownerHeaders())
      expect(res.status).toBe(500)
      expect(((await res.json()) as { code?: string }).code).toBe('restore_points_unreadable')
    } finally {
      chmodSync(dir, 0o700)
    }
  })
})
