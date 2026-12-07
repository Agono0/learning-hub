/**
 * A purge is final against the op log a peer still holds (#5903).
 *
 * #3849 asked whether a purged page can come back through sync. The op log is the one thing that
 * survives the purge on purpose: `collab_ops.page_id` is in `PAGE_ID_COLUMNS_UNDECIDED`
 * (`packages/db/src/repos/pages.ts`), so a peer's ops for the deleted page stay in the log after the
 * page row and its dependents are gone. This test asks the question the issue asks - purge here, and
 * the same peer comes back with the ops it never learned were deleted - and pins the answer.
 *
 * The answer, as of this commit: the page does not come back. `POST /api/collab/ops` resolves the
 * page through `requirePageAccess` before it appends anything, so a push for a purged page is a 404
 * and the log is not touched. Nothing in the tree creates a `workspace_pages` row from a peer's ops:
 * the insert sites are the import, transfer, duplicate, vault-restore and create paths.
 *
 * What this test does NOT prove: that a page cannot return through a backup restore or a workspace
 * transfer, which do create page rows from stored data. That is a different question from sync and
 * is not what #5903 asks.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-purge-sync-')), 'api.db')

let pages: typeof import('@/server/handlers/pages/route')
let onePage: typeof import('@/server/handlers/pages/[id]/route')
let ops: typeof import('@/server/handlers/collab/ops/route')
let trash: typeof import('@/server/handlers/pages/trash/route')
let workspaceId = ''
let scope = ''

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  pages = await import('@/server/handlers/pages/route')
  onePage = await import('@/server/handlers/pages/[id]/route')
  ops = await import('@/server/handlers/collab/ops/route')
  trash = await import('@/server/handlers/pages/trash/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const made = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Purge' }))
  ).json()
  workspaceId = made.workspace.id as string
  scope = `workspaceId=${workspaceId}`
})

const PEER = 'peer-r1'
/** One op the peer created and still holds: a block insert carrying the peer's own replica id. */
const peerOp = { k: 'bi', id: { c: 1, r: PEER }, after: null, block: 'block-from-the-peer' }

describe('a purged page does not come back through the op log', () => {
  it('refuses the peer re-pushing the ops it still holds, and leaves the page gone', async () => {
    const db = await import('@learning-hub/db')
    const pageRepo = await import('@learning-hub/db/repos/pages')

    const created = await (
      await pages.POST(req(`pages?${scope}`, 'POST', { title: 'Doomed', markdown: 'body' }))
    ).json()
    const pageId = created.page.id as string

    // The peer's edit lands while the page is live, so the log really holds it.
    const pushed = await ops.POST(
      req(`collab/ops?${scope}`, 'POST', { pageId, replica: PEER, ops: [peerOp] }),
    )
    expect(pushed.status).toBe(201)
    expect(pageRepo.pageExists(pageId)).toBe(true)

    // Trash it, then purge the deletion for good through the trash route.
    expect(
      (await onePage.DELETE(req(`pages/${pageId}?${scope}`, 'DELETE'), ctx(pageId))).status,
    ).toBe(200)
    const entry = pageRepo.listStoredPageTrash(workspaceId).find((e) => e.rootId === pageId)
    expect(entry).toBeTruthy()
    const purged = await trash.DELETE(
      req(`pages/trash?${scope}&operationId=${encodeURIComponent(entry!.operationId)}`, 'DELETE'),
    )
    expect(purged.status).toBe(200)
    expect(pageRepo.pageExists(pageId)).toBe(false)

    // The op log outlives the page on purpose, which is why the page must not be rebuildable from it.
    expect(db.collabOpsRepo.listOpsSince(pageId, 0, 10)).toHaveLength(1)

    // The peer comes back with the ops it still holds. The page is gone, so the push is refused...
    const again = await ops.POST(
      req(`collab/ops?${scope}`, 'POST', { pageId, replica: PEER, ops: [peerOp] }),
    )
    expect(again.status).toBe(404)

    // ...and nothing about it brought the page back.
    expect(pageRepo.pageExists(pageId)).toBe(false)
    const list = await (await pages.GET(req(`pages?${scope}`))).json()
    expect((list.pages as { id: string }[]).map((p) => p.id)).not.toContain(pageId)
  })

  it('still takes a peer op for a live page, so the 404 above is the purge and not the route', async () => {
    const created = await (
      await pages.POST(req(`pages?${scope}`, 'POST', { title: 'Alive', markdown: 'body' }))
    ).json()
    const pageId = created.page.id as string
    const pushed = await ops.POST(
      req(`collab/ops?${scope}`, 'POST', { pageId, replica: PEER, ops: [peerOp] }),
    )
    expect(pushed.status).toBe(201)
    const db = await import('@learning-hub/db')
    expect(db.collabOpsRepo.listOpsSince(pageId, 0, 10)).toHaveLength(1)
  })
})
