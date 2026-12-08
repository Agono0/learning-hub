/**
 * The assets a purged page takes with it (PGS-004 rule 5, issue #3844).
 *
 * Real rows through the real repositories. The question each case answers is the same one: after a
 * page is purged, does the vault file it showed go too, and does a file some other page still needs
 * stay? The bytes only leave through the blob reclaim, so every case checks the blob table as well as
 * the file row.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/** Different bytes per case, so no two cases share a content hash. */
const bytes = (...seed: number[]) => new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, ...seed])

const DAY = 24 * 60 * 60 * 1000

async function setup() {
  const { initDb } = await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const {
    createStoredPage,
    changeStoredPageTree,
    listStoredPageTrash,
    purgeStoredPageOperations,
    purgeExpiredStoredPageTrash,
  } = await import('../src/repos/pages')
  const { storeWorkspaceFile } = await import('../src/repos/vault')
  const { workspaceFileBlobs, workspaceFiles } = await import('../src/schema')
  const db = await initDb({
    path: join(mkdtempSync(join(tmpdir(), 'page-purge-assets-')), 'db.sqlite'),
  })
  const workspaceId = createPageWorkspace('Asset reclaim', db).id
  return {
    db,
    workspaceId,
    createStoredPage,
    changeStoredPageTree,
    listStoredPageTrash,
    purgeStoredPageOperations,
    purgeExpiredStoredPageTrash,
    storeWorkspaceFile,
    workspaceFileBlobs,
    workspaceFiles,
  }
}

type Ctx = Awaited<ReturnType<typeof setup>>

/** Trash the page, then purge the deletion operation it belongs to. */
function trashAndPurge(ctx: Ctx, pageId: string) {
  ctx.changeStoredPageTree(pageId, ctx.workspaceId, { kind: 'trash' }, ctx.db)
  const [entry] = ctx.listStoredPageTrash(ctx.workspaceId, Date.now(), '', ctx.db)
  expect(entry).toBeTruthy()
  return ctx.purgeStoredPageOperations(ctx.workspaceId, [entry.operationId], ctx.db)
}

const fileRow = (ctx: Ctx, id: string) =>
  ctx.db
    .select()
    .from(ctx.workspaceFiles)
    .all()
    .find((row) => row.id === id)

describe('a purged page takes its assets with it', () => {
  it('retires the vault file only the purged page named, and gives the bytes back', async () => {
    const ctx = await setup()
    const png = bytes(1, 2, 3)
    const file = ctx.storeWorkspaceFile(ctx.workspaceId, { name: 'chart.png', bytes: png }, ctx.db)
    const page = ctx.createStoredPage(
      {
        workspaceId: ctx.workspaceId,
        title: 'Chart fixture',
        markdown: `![chart](lh-file:${file.id})`,
      },
      ctx.db,
    )
    expect(ctx.db.select().from(ctx.workspaceFileBlobs).all()).toHaveLength(1)

    expect(trashAndPurge(ctx, page.id)).toEqual([page.id])

    // The row is retired and then goes with its bytes, the way the orphan-blob reclaim already
    // removes a file row whose hash nothing live names (the hash foreign key is NO ACTION).
    expect(fileRow(ctx, file.id)).toBeUndefined()
    expect(ctx.db.select().from(ctx.workspaceFileBlobs).all()).toHaveLength(0)
  })

  it('keeps a file a live page still names, and keeps its bytes', async () => {
    const ctx = await setup()
    const file = ctx.storeWorkspaceFile(
      ctx.workspaceId,
      { name: 'chart.png', bytes: bytes(4, 5) },
      ctx.db,
    )
    const kept = ctx.createStoredPage(
      {
        workspaceId: ctx.workspaceId,
        title: 'Kept fixture',
        markdown: `![chart](lh-file:${file.id})`,
      },
      ctx.db,
    )
    const purged = ctx.createStoredPage(
      {
        workspaceId: ctx.workspaceId,
        title: 'Purged fixture',
        markdown: `![chart](lh-file:${file.id})`,
      },
      ctx.db,
    )

    expect(trashAndPurge(ctx, purged.id)).toEqual([purged.id])

    expect(fileRow(ctx, file.id)?.deletedAt).toBeNull()
    expect(ctx.db.select().from(ctx.workspaceFileBlobs).all()).toHaveLength(1)
    expect(kept.id).not.toBe(purged.id)
  })

  it('keeps a file a trashed page still names, because that page can be restored', async () => {
    const ctx = await setup()
    const file = ctx.storeWorkspaceFile(
      ctx.workspaceId,
      { name: 'chart.png', bytes: bytes(6, 7) },
      ctx.db,
    )
    const restorable = ctx.createStoredPage(
      {
        workspaceId: ctx.workspaceId,
        title: 'Restorable fixture',
        markdown: `![chart](lh-file:${file.id})`,
      },
      ctx.db,
    )
    const purged = ctx.createStoredPage(
      {
        workspaceId: ctx.workspaceId,
        title: 'Purged fixture',
        markdown: `![chart](lh-file:${file.id})`,
      },
      ctx.db,
    )
    ctx.changeStoredPageTree(restorable.id, ctx.workspaceId, { kind: 'trash' }, ctx.db)

    expect(trashAndPurge(ctx, purged.id)).toEqual([purged.id])

    expect(fileRow(ctx, file.id)?.deletedAt).toBeNull()
    expect(ctx.db.select().from(ctx.workspaceFileBlobs).all()).toHaveLength(1)
  })

  it('leaves a vault file no page ever named alone', async () => {
    const ctx = await setup()
    const loose = ctx.storeWorkspaceFile(
      ctx.workspaceId,
      { name: 'notes.png', bytes: bytes(8, 9) },
      ctx.db,
    )
    const purged = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Purged fixture', markdown: 'no attachments here' },
      ctx.db,
    )

    trashAndPurge(ctx, purged.id)

    expect(fileRow(ctx, loose.id)?.deletedAt).toBeNull()
    expect(ctx.db.select().from(ctx.workspaceFileBlobs).all()).toHaveLength(1)
  })

  it('keeps shared bytes while one live file row still names them', async () => {
    const ctx = await setup()
    const same = bytes(10, 11, 12)
    const kept = ctx.storeWorkspaceFile(ctx.workspaceId, { name: 'one.png', bytes: same }, ctx.db)
    const orphan = ctx.storeWorkspaceFile(ctx.workspaceId, { name: 'two.png', bytes: same }, ctx.db)
    // Two rows, one content hash.
    expect(kept.hash).toBe(orphan.hash)
    ctx.createStoredPage(
      {
        workspaceId: ctx.workspaceId,
        title: 'Kept fixture',
        markdown: `![one](lh-file:${kept.id})`,
      },
      ctx.db,
    )
    const purged = ctx.createStoredPage(
      {
        workspaceId: ctx.workspaceId,
        title: 'Purged fixture',
        markdown: `![two](lh-file:${orphan.id})`,
      },
      ctx.db,
    )

    trashAndPurge(ctx, purged.id)

    expect(fileRow(ctx, orphan.id)?.deletedAt).toBeTypeOf('number')
    expect(fileRow(ctx, kept.id)?.deletedAt).toBeNull()
    expect(ctx.db.select().from(ctx.workspaceFileBlobs).all()).toHaveLength(1)
  })

  it('the daily sweep reclaims the same way', async () => {
    const ctx = await setup()
    const file = ctx.storeWorkspaceFile(
      ctx.workspaceId,
      { name: 'chart.png', bytes: bytes(13, 14) },
      ctx.db,
    )
    const page = ctx.createStoredPage(
      {
        workspaceId: ctx.workspaceId,
        title: 'Old fixture',
        markdown: `![chart](lh-file:${file.id})`,
      },
      ctx.db,
    )
    ctx.changeStoredPageTree(page.id, ctx.workspaceId, { kind: 'trash' }, ctx.db)

    // 31 days later, the scheduled purge is what runs.
    expect(ctx.purgeExpiredStoredPageTrash(ctx.workspaceId, Date.now() + 31 * DAY, ctx.db)).toBe(1)

    expect(fileRow(ctx, file.id)).toBeUndefined()
    expect(ctx.db.select().from(ctx.workspaceFileBlobs).all()).toHaveLength(0)
  })
})
