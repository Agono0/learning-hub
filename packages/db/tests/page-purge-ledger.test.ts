/**
 * A purge survives a restore (#6092).
 *
 * The question each case answers is the one the issue asked: after a page is purged, can a restore or
 * an import bring it back? The ledger is written in the purge's own transaction, kept across a Full
 * Replace and re-applied to the restored data, and the vault import reads it before it writes. Where
 * identity does not survive - a restore that creates pages under new ids - the ledger can only report
 * a title match, and one case pins that too, because it is the limit of the feature and not a gap.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/** Two ids in the shape the app mints, so a plan built here passes the same checks a real one does. */
const PLAN_PAGE_ID = '01J8ZQK7X9V3M2N4P5Q6R7S8T9'
const PLAN_FRESH_ID = '01J8ZQK7X9V3M2N4P5Q6R7S8TA'

async function setup() {
  const { initDb } = await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const pages = await import('../src/repos/pages')
  const vault = await import('../src/repos/vault')
  const ledger = await import('../src/restore-purges')
  const { pagePurges, workspacePages, workspacePageBodies } = await import('../src/schema')
  const db = await initDb({
    path: join(mkdtempSync(join(tmpdir(), 'page-purge-ledger-')), 'db.sqlite'),
  })
  const workspaceId = createPageWorkspace('Purge ledger', db).id
  return { db, workspaceId, pages, vault, ledger, pagePurges, workspacePages, workspacePageBodies }
}

type Ctx = Awaited<ReturnType<typeof setup>>

/** Trash a page, then purge the deletion operation it belongs to, the way the trash screen does. */
function trashAndPurge(ctx: Ctx, pageId: string) {
  ctx.pages.changeStoredPageTree(pageId, ctx.workspaceId, { kind: 'trash' }, ctx.db)
  const [entry] = ctx.pages.listStoredPageTrash(ctx.workspaceId, Date.now(), '', ctx.db)
  expect(entry).toBeTruthy()
  return ctx.pages.purgeStoredPageOperations(ctx.workspaceId, [entry.operationId], ctx.db)
}

const planPage = (id: string, title: string) => ({
  id,
  path: `${title}.md`,
  parentId: null,
  title,
  icon: null,
  kind: 'note',
  locked: false,
  aliases: [],
  properties: {},
  markdown: `${title} body`,
  createdAt: null,
  updatedAt: null,
  action: 'create' as const,
  placeholder: false,
})

const planOf = (pages: ReturnType<typeof planPage>[]) =>
  ({
    pages,
    files: [],
    canvases: [],
    dedupedFiles: 0,
    issues: [],
    skipped: [],
    links: { resolved: 0, unresolved: 0, embeds: 0, missingEmbeds: 0 },
    fingerprint: 'purge-ledger',
    totalBytes: 0,
  }) as unknown as Parameters<Ctx['vault']['importStoredVault']>[1]

describe('the purge ledger', () => {
  it('records the page, its title and the operation that purged it', async () => {
    const ctx = await setup()
    const page = ctx.pages.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Draft', markdown: 'body' },
      ctx.db,
    )
    expect(trashAndPurge(ctx, page.id)).toEqual([page.id])
    const rows = ctx.db.select().from(ctx.pagePurges).all()
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      workspaceId: ctx.workspaceId,
      pageId: page.id,
      title: 'Draft',
    })
    expect(rows[0]!.operationId).toBeTruthy()
    expect(rows[0]!.purgedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })

  it('takes a purged page back out of data a restore put back', async () => {
    const ctx = await setup()
    const page = ctx.pages.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Draft', markdown: 'body' },
      ctx.db,
    )
    trashAndPurge(ctx, page.id)
    // A Full Replace from a backup taken before the purge: the row comes back with its own id.
    ctx.pages.createStoredPage(
      { workspaceId: ctx.workspaceId, id: page.id, title: 'Draft', markdown: 'restored' },
      ctx.db,
    )
    expect(ctx.pages.getStoredPage(page.id, ctx.workspaceId, ctx.db).page.id).toBe(page.id)

    const recorded = ctx.ledger.recordedPagePurges(ctx.db.$client)
    const report = ctx.ledger.reapplyRecordedPagePurges(recorded, ctx.db.$client)
    expect(report.pages).toBe(1)
    expect(report.pageIds).toEqual([page.id])
    expect(report.workspaces).toEqual([ctx.workspaceId])
    // The page is gone again, so the read throws rather than returning it (#6092).
    expect(() => ctx.pages.getStoredPage(page.id, ctx.workspaceId, ctx.db)).toThrow()
    expect(
      ctx.db
        .select()
        .from(ctx.workspacePageBodies)
        .all()
        .filter((row) => row.pageId === page.id),
    ).toHaveLength(0)
    expect(
      ctx.db
        .select()
        .from(ctx.workspacePages)
        .all()
        .filter((row) => row.id === page.id),
    ).toHaveLength(0)
  })

  it('is idempotent: a second re-apply finds nothing to take out', async () => {
    const ctx = await setup()
    const page = ctx.pages.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Draft', markdown: 'body' },
      ctx.db,
    )
    trashAndPurge(ctx, page.id)
    ctx.pages.createStoredPage(
      { workspaceId: ctx.workspaceId, id: page.id, title: 'Draft', markdown: 'restored' },
      ctx.db,
    )
    const recorded = ctx.ledger.recordedPagePurges(ctx.db.$client)
    expect(ctx.ledger.reapplyRecordedPagePurges(recorded, ctx.db.$client).pages).toBe(1)
    expect(ctx.ledger.reapplyRecordedPagePurges(recorded, ctx.db.$client).pages).toBe(0)
  })

  it('leaves a page the ledger does not name alone', async () => {
    const ctx = await setup()
    const purged = ctx.pages.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Draft', markdown: 'body' },
      ctx.db,
    )
    const kept = ctx.pages.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Keep me', markdown: 'body' },
      ctx.db,
    )
    trashAndPurge(ctx, purged.id)
    ctx.ledger.reapplyRecordedPagePurges(
      ctx.ledger.recordedPagePurges(ctx.db.$client),
      ctx.db.$client,
    )
    expect(ctx.pages.getStoredPage(kept.id, ctx.workspaceId, ctx.db).page.id).toBe(kept.id)
  })

  it('leaves a purged page out of a vault import and says which one', async () => {
    const ctx = await setup()
    const page = ctx.pages.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Draft', markdown: 'body' },
      ctx.db,
    )
    trashAndPurge(ctx, page.id)
    const plan = planOf([planPage(page.id, 'Draft'), planPage(PLAN_FRESH_ID, 'Fresh')])
    const result = ctx.vault.importStoredVault(ctx.workspaceId, plan, ctx.db)
    expect(result.purged).toEqual([page.id])
    expect(result.created).toBe(1)
    const titles = ctx.pages.listStoredPages(ctx.workspaceId, false, ctx.db).map((row) => row.title)
    expect(titles).toContain('Fresh')
    expect(titles).not.toContain('Draft')
  })

  it('reports a purged title when a restore recreates the page under a new id', async () => {
    // The limit of the feature: new ids mean no identity, so the ledger reports rather than refuses.
    const ctx = await setup()
    const page = ctx.pages.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Draft', markdown: 'body' },
      ctx.db,
    )
    trashAndPurge(ctx, page.id)
    const recreated = ctx.pages.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Draft', markdown: 'body' },
      ctx.db,
    )
    expect(recreated.id).not.toBe(page.id)
    expect(ctx.ledger.purgedTitleMatches(ctx.workspaceId, ['Draft', 'Unrelated'], ctx.db)).toEqual([
      'Draft',
    ])
    expect(ctx.ledger.purgedTitleMatches(ctx.workspaceId, ['Unrelated'], ctx.db)).toEqual([])
  })
})
