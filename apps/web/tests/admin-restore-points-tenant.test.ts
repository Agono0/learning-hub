/**
 * POST /api/admin/restore-points { action: 'snapshot' } reads the workspace's pages. A workspace
 * with no page-workspace row (one made by `create-tenant`) makes that read throw a PageError, which
 * the route let through as a 500 for the owner. It answers 404, as the page routes do; a workspace
 * that has the row still takes its snapshot.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-rp-tenant-')), 'a.db')
process.env.LEARNING_HUB_DATA_DIR = mkdtempSync(join(tmpdir(), 'lh-rp-data-'))

let POST: (req: Request) => Promise<Response>
let GET: (req: Request) => Promise<Response>
let pageWorkspaceId: string
let tenantId: string

const post = (workspaceId: string) =>
  POST(
    new Request('http://localhost/api/admin/restore-points', {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify({ workspaceId, action: 'snapshot' }),
    }),
  )
const list = (workspaceId: string) =>
  GET(
    new Request(`http://localhost/api/admin/restore-points?workspaceId=${workspaceId}`, {
      headers: ownerHeaders(),
    }),
  )

beforeAll(async () => {
  const owner = await makeTestOwner()
  const store = await import('@learning-hub/db')
  const { createPageWorkspace } = await import('@learning-hub/db/repos/workspaces')
  pageWorkspaceId = createPageWorkspace('Snapshots').id
  tenantId = store.createWorkspace({
    name: 'Tenant only',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  const m = await import('../src/server/handlers/admin/restore-points/route')
  POST = m.POST
  GET = m.GET
})

describe('admin restore points, snapshot', () => {
  it('takes a snapshot of a workspace that has a page-workspace row', async () => {
    expect((await post(pageWorkspaceId)).status).toBe(200)
    const body = (await (await list(pageWorkspaceId)).json()) as { points: unknown[] }
    expect(body.points).toHaveLength(1)
  })

  it('answers 404, not 500, for a workspace with no page-workspace row, and keeps no point', async () => {
    expect((await post(tenantId)).status).toBe(404)
    const body = (await (await list(tenantId)).json()) as { points: unknown[] }
    expect(body.points).toHaveLength(0)
  })
})
