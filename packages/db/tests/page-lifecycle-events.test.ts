/**
 * The two page-lifecycle events PGS-004 rule 5 names: `page.purged` and `page.restored` (#3844).
 *
 * Real rows through the real repositories, because the question is not "does the emitter exist" but
 * "does a purge and a restore actually leave a fact behind for the event stream to serve". Both
 * events are emitted from the store rather than from a route, so this file exercises the store
 * directly and the routes get them for free: the trash listing, the scheduled sweep, the trash
 * delete, empty trash, the restore route and the content-restore plan all arrive at these two
 * functions.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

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
  const { hubEvents } = await import('../src/schema')
  const db = await initDb({
    path: join(mkdtempSync(join(tmpdir(), 'page-lifecycle-events-')), 'db.sqlite'),
  })
  const workspaceId = createPageWorkspace('Lifecycle events', db).id
  return {
    db,
    workspaceId,
    createStoredPage,
    changeStoredPageTree,
    listStoredPageTrash,
    purgeStoredPageOperations,
    purgeExpiredStoredPageTrash,
    hubEvents,
  }
}

type Ctx = Awaited<ReturnType<typeof setup>>

/** Every event of one type in the workspace, oldest first. */
function eventsOf(ctx: Ctx, type: string) {
  return ctx.db
    .select()
    .from(ctx.hubEvents)
    .all()
    .filter((row) => row.workspaceId === ctx.workspaceId && row.type === type)
}

describe('a purge leaves a page.purged fact behind', () => {
  it('names the operation and every page it took, once for the call', async () => {
    const ctx = await setup()
    const parent = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Parent', markdown: 'body' },
      ctx.db,
    )
    const child = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Child', markdown: 'body', parentId: parent.id },
      ctx.db,
    )
    ctx.changeStoredPageTree(parent.id, ctx.workspaceId, { kind: 'trash' }, ctx.db)
    const [entry] = ctx.listStoredPageTrash(ctx.workspaceId, Date.now(), '', ctx.db)
    expect(entry).toBeTruthy()

    expect(ctx.purgeStoredPageOperations(ctx.workspaceId, [entry.operationId], ctx.db).sort()).toEqual(
      [parent.id, child.id].sort(),
    )

    const events = eventsOf(ctx, 'page.purged')
    expect(events).toHaveLength(1)
    const data = events[0].data as { operationIds: string[]; pageIds: string[]; pages: number }
    expect(data.operationIds).toEqual([entry.operationId])
    expect(data.pageIds.sort()).toEqual([parent.id, child.id].sort())
    expect(data.pages).toBe(2)
  })

  it('says nothing when the purge found nothing, so an idle sweep is not an event', async () => {
    const ctx = await setup()
    const page = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Live', markdown: 'body' },
      ctx.db,
    )
    expect(ctx.purgeStoredPageOperations(ctx.workspaceId, ['op-that-does-not-exist'], ctx.db)).toEqual(
      [],
    )
    // The scheduled sweep's own path, on a workspace with no trash at all.
    expect(ctx.purgeExpiredStoredPageTrash(ctx.workspaceId, Date.now(), ctx.db)).toBe(0)
    expect(eventsOf(ctx, 'page.purged')).toHaveLength(0)
    expect(page.id).toBeTruthy()
  })

  it('emits from the expiry path too, which is the one the scheduled sweep calls', async () => {
    const ctx = await setup()
    const page = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Expired', markdown: 'body' },
      ctx.db,
    )
    ctx.changeStoredPageTree(page.id, ctx.workspaceId, { kind: 'trash' }, ctx.db)

    // 31 days later: past the 30-day window, so the sweep's own function takes it.
    expect(ctx.purgeExpiredStoredPageTrash(ctx.workspaceId, Date.now() + 31 * DAY, ctx.db)).toBe(1)

    const events = eventsOf(ctx, 'page.purged')
    expect(events).toHaveLength(1)
    expect((events[0].data as { pageIds: string[] }).pageIds).toEqual([page.id])
  })
})

describe('a restore leaves a page.restored fact behind', () => {
  it('names the page and its title, so a listener does not have to look it up', async () => {
    const ctx = await setup()
    const page = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Bring me back', markdown: 'body' },
      ctx.db,
    )
    ctx.changeStoredPageTree(page.id, ctx.workspaceId, { kind: 'trash' }, ctx.db)
    expect(eventsOf(ctx, 'page.restored')).toHaveLength(0)

    ctx.changeStoredPageTree(page.id, ctx.workspaceId, { kind: 'restore' }, ctx.db)

    const events = eventsOf(ctx, 'page.restored')
    expect(events).toHaveLength(1)
    expect(events[0].data).toMatchObject({ pageId: page.id, title: 'Bring me back' })
  })

  it('does not fire for a move or a trash, which are not restores', async () => {
    const ctx = await setup()
    const page = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Moved', markdown: 'body' },
      ctx.db,
    )
    const other = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Other', markdown: 'body' },
      ctx.db,
    )
    ctx.changeStoredPageTree(page.id, ctx.workspaceId, { kind: 'move', parentId: other.id }, ctx.db)
    ctx.changeStoredPageTree(page.id, ctx.workspaceId, { kind: 'trash' }, ctx.db)
    expect(eventsOf(ctx, 'page.restored')).toHaveLength(0)
  })
})
