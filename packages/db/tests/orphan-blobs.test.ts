/**
 * Attachment bytes nothing points at: the reader and the reclaim (spec 22.9 REL-1001).
 *
 * Real rows through the real repositories. The interesting fact these tests pin down is that
 * `deleteWorkspaceFile` is a soft delete and nothing removes a blob, so the bytes of a deleted
 * attachment stay on disk until something reclaims them.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/** Different bytes per case, so no two cases share a content hash. */
const bytes = (...seed: number[]) => new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, ...seed])

async function setup() {
  const { initDb } = await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const { createStoredPage, changeStoredPageTree } = await import('../src/repos/pages')
  const { storeWorkspaceFile, deleteWorkspaceFile } = await import('../src/repos/vault')
  const { findOrphanBlobs, reclaimOrphanBlobs } = await import('../src/repos/orphan-blobs')
  const { workspaceFileBlobs, workspaceFiles, workspacePageBodies } = await import('../src/schema')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'orphan-blobs-')), 'db.sqlite') })
  const workspaceId = createPageWorkspace('Integrity', db).id
  return {
    db,
    workspaceId,
    createStoredPage,
    changeStoredPageTree,
    storeWorkspaceFile,
    deleteWorkspaceFile,
    findOrphanBlobs,
    reclaimOrphanBlobs,
    workspaceFileBlobs,
    workspaceFiles,
    workspacePageBodies,
  }
}

describe('orphan attachment bytes', () => {
  it('finds and clears the bytes of a file whose page and file row are both gone', async () => {
    const ctx = await setup()
    const png = bytes(1, 2, 3)
    const file = ctx.storeWorkspaceFile(ctx.workspaceId, { name: 'chart.png', bytes: png }, ctx.db)
    const page = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Chart', markdown: `![chart](lh-file:${file.id})` },
      ctx.db,
    )
    // The body really does carry the attachment id, which is what the scan reads.
    const body = ctx.db.select().from(ctx.workspacePageBodies).all()
    expect(JSON.stringify(body)).toContain(`lh-file:${file.id}`)

    // The person deletes the file from the vault and trashes the page that showed it.
    expect(ctx.deleteWorkspaceFile(file.id, ctx.workspaceId, ctx.db)).toBe(true)
    ctx.changeStoredPageTree(page.id, ctx.workspaceId, { kind: 'trash' }, ctx.db)

    // The bytes are still there, and now nothing can render them.
    expect(ctx.db.select().from(ctx.workspaceFileBlobs).all()).toHaveLength(1)

    const found = ctx.findOrphanBlobs(ctx.db)
    expect(found.orphans).toHaveLength(1)
    expect(found.orphans[0]).toMatchObject({ bytes: png.length, fileIds: [file.id] })
    expect(found.scanIncomplete).toBe(false)
    expect(found.reachedLimit).toBe(false)
    // A trashed page is not in front of anyone, so its embed is not reported as broken.
    expect(found.brokenRefs).toEqual([])

    const result = ctx.reclaimOrphanBlobs(ctx.db)
    expect(result.deletedBlobs).toBe(1)
    expect(result.deletedFileRows).toBe(1)
    expect(result.bytes).toBe(png.length)
    expect(result.plan.deferred).toBe(0)
    expect(result.after.orphans).toEqual([])
    expect(ctx.db.select().from(ctx.workspaceFileBlobs).all()).toEqual([])
    // The tombstone went with the bytes, because the hash foreign key is NO ACTION.
    expect(ctx.db.select().from(ctx.workspaceFiles).all()).toEqual([])
  })

  it('never touches the bytes of a file a live page still shows', async () => {
    const ctx = await setup()
    const png = bytes(4, 5, 6)
    const file = ctx.storeWorkspaceFile(ctx.workspaceId, { name: 'kept.png', bytes: png }, ctx.db)
    ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Kept', markdown: `![kept](lh-file:${file.id})` },
      ctx.db,
    )

    const found = ctx.findOrphanBlobs(ctx.db)
    expect(found.orphans).toEqual([])
    expect(found.brokenRefs).toEqual([])

    const result = ctx.reclaimOrphanBlobs(ctx.db)
    expect(result.deletedBlobs).toBe(0)
    expect(result.deletedFileRows).toBe(0)
    expect(result.bytes).toBe(0)
    expect(ctx.db.select().from(ctx.workspaceFileBlobs).all()).toHaveLength(1)
    expect(ctx.db.select().from(ctx.workspaceFiles).all()).toHaveLength(1)
  })

  it('reports a page that names a file with no row, and deletes nothing of it', async () => {
    const ctx = await setup()
    const page = ctx.createStoredPage(
      {
        workspaceId: ctx.workspaceId,
        title: 'Dangling',
        markdown: '![gone](lh-file:no-such-file-row)',
      },
      ctx.db,
    )
    const found = ctx.findOrphanBlobs(ctx.db)
    expect(found.orphans).toEqual([])
    expect(found.brokenRefs).toEqual([
      { pageId: page.id, fileId: 'no-such-file-row', reason: 'no-file-row' },
    ])
    // Reported, never repaired: the page is the person's, so its block is left alone.
    const result = ctx.reclaimOrphanBlobs(ctx.db)
    expect(result.deletedBlobs).toBe(0)
    expect(result.after.brokenRefs).toHaveLength(1)
  })

  it('reports a live page whose file row is deleted, and reclaims the bytes it cannot show', async () => {
    const ctx = await setup()
    const png = bytes(7, 8, 9)
    const file = ctx.storeWorkspaceFile(ctx.workspaceId, { name: 'lost.png', bytes: png }, ctx.db)
    const page = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Lost', markdown: `![lost](lh-file:${file.id})` },
      ctx.db,
    )
    ctx.deleteWorkspaceFile(file.id, ctx.workspaceId, ctx.db)

    const found = ctx.findOrphanBlobs(ctx.db)
    // A page that names a deleted file is already showing a missing file: the bytes cannot render it.
    expect(found.orphans).toHaveLength(1)
    expect(found.brokenRefs).toEqual([{ pageId: page.id, fileId: file.id, reason: 'file-deleted' }])

    const result = ctx.reclaimOrphanBlobs(ctx.db)
    expect(result.deletedBlobs).toBe(1)
    expect(result.bytes).toBe(png.length)
    // The page still names the file, and the report still says so after the reclaim.
    expect(result.after.brokenRefs).toEqual([
      { pageId: page.id, fileId: file.id, reason: 'no-file-row' },
    ])
  })

  it('reclaims in steps and reports what one run left for the next', async () => {
    const ctx = await setup()
    const files = [bytes(20, 1), bytes(21, 2, 3), bytes(22, 4, 5, 6)].map((png, index) =>
      ctx.storeWorkspaceFile(ctx.workspaceId, { name: `f${index}.png`, bytes: png }, ctx.db),
    )
    for (const file of files) ctx.deleteWorkspaceFile(file.id, ctx.workspaceId, ctx.db)

    const found = ctx.findOrphanBlobs(ctx.db)
    expect(found.orphans).toHaveLength(3)
    expect(found.totalBlobs).toBe(3)
    expect(found.reachedLimit).toBe(false)
    // Largest first, so a capped run frees as much as it can.
    expect(found.orphans[0]!.bytes).toBeGreaterThanOrEqual(found.orphans[2]!.bytes)

    const result = ctx.reclaimOrphanBlobs(ctx.db, 2)
    expect(result.deletedBlobs).toBe(2)
    expect(result.plan.deferred).toBe(1)
    expect(result.after.orphans).toHaveLength(1)
    expect(ctx.db.select().from(ctx.workspaceFileBlobs).all()).toHaveLength(1)
  })
})
