/**
 * Link events at the write path (spec 05.23 KNW-370 rule 5).
 *
 * `rebuildWorkspacePageLinks` is the only writer of `workspace_page_links`, so the event log is
 * wired there: a rebuild that changes a page's link set appends add/remove events in the same call
 * as the link write, and a rebuild that changes nothing appends none. The repo tests prove
 * `recordLinkEvents` itself; this file proves the wire, driving a real body edit through
 * `insertPageBlock` and `deletePageBlock` and reading the log back.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { createPageWorkspace } from '../src/repos/workspaces'
import { createStoredPage } from '../src/repos/pages'
import { deletePageBlock, insertPageBlock } from '../src/repos/blocks'
import { rebuildWorkspacePageLinks } from '../src/repos/page-links'
import { workspacePageLinks } from '../src/schema'
import { listLinkEvents } from '../src/repos/link-events'

let db: LearningHubDB
let newBlockId: typeof import('@learning-hub/core/blocks/index').newBlockId

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'linkwire-')), 'db.sqlite') })
  newBlockId = (await import('@learning-hub/core/blocks/index')).newBlockId
})

/** A link run, written the way the editor writes one. */
const pageLink = (title: string) => ({ t: '\ufffc', ref: { kind: 'page', title } }) as const

/** A workspace with a source page that links to a target page through a block-editor body. */
function workspaceWithLink(title: string) {
  const workspace = createPageWorkspace(title, db)
  const target = createStoredPage({ workspaceId: workspace.id, title: 'Target' }, db)
  const source = createStoredPage({ workspaceId: workspace.id, title: 'Source' }, db)
  const block = insertPageBlock(
    {
      id: newBlockId(),
      pageId: source.id,
      type: 'paragraph',
      text: [{ t: 'see ' }, pageLink('Target')],
    },
    { db },
  )
  const blockId = block.find((b) => b.type === 'paragraph')?.id ?? ''
  return { workspace, target, source, blockId }
}

describe('rebuildWorkspacePageLinks writes the event log', () => {
  // Writing a block already rebuilds the link index, so the body edit itself logs the event.
  it('appends one add event when a page gains a link, with ids only', () => {
    const { workspace, target, source } = workspaceWithLink('Wire add')
    const events = listLinkEvents(workspace.id, db)
    expect(
      events.map(({ sourceId, targetId, kind, actorId }) => ({
        sourceId,
        targetId,
        kind,
        actorId,
      })),
    ).toEqual([{ sourceId: source.id, targetId: target.id, kind: 'add', actorId: 'local' }])
    // Rule 6: the event carries ids only, never the link text or the block context.
    expect(JSON.stringify(events)).not.toContain('Target')
  })

  it('appends nothing when a rebuild changes no link', () => {
    const { workspace } = workspaceWithLink('Wire noop')
    rebuildWorkspacePageLinks(db, workspace.id, { now: 2_000 })
    rebuildWorkspacePageLinks(db, workspace.id, { now: 3_000 })
    expect(listLinkEvents(workspace.id, db)).toHaveLength(1)
  })

  it('appends a remove event when the link leaves the body', () => {
    const { workspace, target, source, blockId } = workspaceWithLink('Wire remove')
    deletePageBlock(source.id, blockId, { db })
    const events = listLinkEvents(workspace.id, db)
    expect(events.map(({ targetId, kind }) => ({ targetId, kind }))).toEqual([
      { targetId: target.id, kind: 'add' },
      { targetId: target.id, kind: 'remove' },
    ])
  })

  it('honours the injected actor and clock', () => {
    const { workspace, source } = workspaceWithLink('Wire actor')
    // Drop the stored link row so the next rebuild sees the link as new.
    db.delete(workspacePageLinks).where(eq(workspacePageLinks.sourcePageId, source.id)).run()
    rebuildWorkspacePageLinks(db, workspace.id, { now: 6_000, actorId: 'someone' })
    const injected = listLinkEvents(workspace.id, db).filter((e) => e.actorId === 'someone')
    expect(injected.map(({ kind, createdAt }) => ({ kind, createdAt }))).toEqual([
      { kind: 'add', createdAt: 6_000 },
    ])
  })
})
