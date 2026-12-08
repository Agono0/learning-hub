import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import {
  defaultRegistry,
  newBlockId,
  parseBlock,
  serializeBlock,
} from '@learning-hub/core/blocks/index'
import type { Block } from '@learning-hub/core/blocks/index'
import { pagesWorkspacesMigration } from '../src/migrations/044-pages-workspaces'
import { blocksMigration } from '../src/migrations/056-blocks'
import { createMigrationContext } from '../src/migrations/runner'
import type { LearningHubDB, RawSqliteHandle } from '../src/index'
import { workspaceBlocks, workspacePageBodies } from '../src/schema'
import {
  BlockLimitError,
  MAX_PAGE_BLOCKS,
  checkPageIntegrity,
  convertPageBlock,
  deletePageBlock,
  getPageTree,
  insertPageBlock,
  invalidatePageBlocks,
  purgeDeletedBlocks,
  restorePageBlock,
  reuseBlockIds,
  updatePageBlock,
} from '../src/repos/blocks'

async function setup() {
  const { initDb, getRawDb } = await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'blocks-')), 'db.sqlite') })
  const workspace = createPageWorkspace('Blocks', db)
  return { db, raw: getRawDb(), workspaceId: workspace.id }
}

const body = (db: LearningHubDB, pageId: string) =>
  db.select().from(workspacePageBodies).where(eq(workspacePageBodies.pageId, pageId)).get()!
const rows = (db: LearningHubDB, pageId: string) =>
  db.select().from(workspaceBlocks).where(eq(workspaceBlocks.pageId, pageId)).all()

/** Write a body straight into the JSON column, the way every pre-1b writer does. */
function putJsonBody(db: LearningHubDB, pageId: string, blocks: Block[]) {
  db.update(workspacePageBodies)
    .set({ blocks: blocks.map(serializeBlock), blocksMigratedAt: null })
    .where(eq(workspacePageBodies.pageId, pageId))
    .run()
}

let clock = 1_000
function mk(pageId: string, over: Partial<Block> & Pick<Block, 'id' | 'position'>): Block {
  clock += 1
  return {
    pageId,
    parentId: null,
    type: 'paragraph',
    props: {},
    text: [{ t: `text ${over.id}` }],
    createdAt: clock,
    updatedAt: clock,
    deletedAt: null,
    ...over,
  }
}

describe('migration 056', () => {
  it('is idempotent and keeps existing page data', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    pagesWorkspacesMigration.up(ctx)
    raw.exec(
      "INSERT INTO page_workspaces VALUES('w','W',NULL,1,NULL); INSERT INTO workspace_pages VALUES('p','w',NULL,'doc','T',NULL,NULL,'{}','a',0,1,1,NULL,NULL); INSERT INTO workspace_page_bodies(page_id,blocks,legacy_content,updated_at) VALUES('p','[{\"id\":\"b1\"}]','legacy',1);",
    )
    blocksMigration.up(ctx)
    blocksMigration.up(ctx)
    expect(ctx.hasTable('workspace_blocks')).toBe(true)
    expect(ctx.hasColumn('workspace_page_bodies', 'blocks_migrated_at')).toBe(true)
    expect(
      raw
        .prepare('SELECT blocks, legacy_content, blocks_migrated_at FROM workspace_page_bodies')
        .get(),
    ).toEqual({
      blocks: '[{"id":"b1"}]',
      legacy_content: 'legacy',
      blocks_migrated_at: null,
    })
    raw.close()
  })
})

describe('lazy copy of the JSON body', () => {
  it('keeps block ids, leaves the JSON untouched and is a no-op the second time', async () => {
    const { db, workspaceId } = await setup()
    const { createStoredPage } = await import('../src/repos/pages')
    const page = createStoredPage(
      { workspaceId, title: 'P', markdown: '# One\n\nTwo\n\n- three' },
      db,
    )
    const before = body(db, page.id)
    expect(before.blocksMigratedAt).toBeNull()
    expect(rows(db, page.id)).toHaveLength(0)
    const first = getPageTree(page.id, { db })
    expect(first.map((b) => b.id).sort()).toEqual(
      (before.blocks as { id: string }[]).map((b) => b.id).sort(),
    )
    const after = body(db, page.id)
    expect(after.blocks).toEqual(before.blocks)
    expect(after.blocksMigratedAt).not.toBeNull()
    const stamp = after.blocksMigratedAt
    expect(getPageTree(page.id, { db })).toEqual(first)
    expect(body(db, page.id).blocksMigratedAt).toBe(stamp)
    expect(rows(db, page.id)).toHaveLength(first.length)
  })

  it('round trips 1,000 mixed blocks deep-equal', async () => {
    const { db, workspaceId } = await setup()
    const { createStoredPage } = await import('../src/repos/pages')
    const page = createStoredPage({ workspaceId, title: 'Big' }, db)
    const types = ['paragraph', 'heading', 'quote', 'code'] as const
    const blocks: Block[] = []
    for (let i = 0; i < 1000; i++) {
      const raw = {
        id: newBlockId(),
        pageId: page.id,
        parentId: null,
        type: types[i % types.length],
        props: {},
        text: [{ t: `block ${i}`, ...(i % 7 === 0 ? { m: { b: true } } : {}) }],
        position: String(i).padStart(5, '0'),
        createdAt: i,
        updatedAt: i,
        deletedAt: i % 50 === 0 ? 99 : null,
      }
      blocks.push(parseBlock(defaultRegistry, raw, page.id))
    }
    putJsonBody(db, page.id, blocks)
    const loaded = getPageTree(page.id, { db, includeDeleted: true })
    expect(loaded).toHaveLength(1000)
    const byId = new Map(blocks.map((b) => [b.id, b]))
    for (const b of loaded) expect(b).toEqual(byId.get(b.id))
  })

  it('loads an unknown type as unsupported and writes the original data back unchanged', async () => {
    const { db, workspaceId } = await setup()
    const { createStoredPage } = await import('../src/repos/pages')
    const page = createStoredPage({ workspaceId, title: 'U' }, db)
    const raw = {
      id: 'x1',
      pageId: page.id,
      parentId: null,
      type: 'future-widget',
      props: { a: 1 },
      text: [{ t: 'kept' }],
      position: 'a',
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    }
    db.update(workspacePageBodies)
      .set({ blocks: [raw] })
      .where(eq(workspacePageBodies.pageId, page.id))
      .run()
    const [block] = getPageTree(page.id, { db })
    expect(block.type).toBe('unsupported')
    const stored = rows(db, page.id)[0]
    expect(stored.type).toBe('future-widget')
    expect(stored.props).toEqual({ a: 1 })
    expect(stored.text).toEqual([{ t: 'kept' }])
    expect(serializeBlock(block)).toEqual(raw)
  })

  it('leaves entries without an id or with a repeated id in the JSON array and counts the rest', async () => {
    const { db, workspaceId } = await setup()
    const { createStoredPage } = await import('../src/repos/pages')
    const page = createStoredPage({ workspaceId, title: 'Odd' }, db)
    const ok = mk(page.id, { id: 'a', position: 'a' })
    db.update(workspacePageBodies)
      .set({ blocks: [serializeBlock(ok), serializeBlock(ok), { type: 'paragraph' }] })
      .where(eq(workspacePageBodies.pageId, page.id))
      .run()
    expect(getPageTree(page.id, { db }).map((b) => b.id)).toEqual(['a'])
    expect(body(db, page.id).blocks).toHaveLength(3)
  })
})

describe('block operations on rows', () => {
  async function pageWithTree() {
    const ctx = await setup()
    const { createStoredPage } = await import('../src/repos/pages')
    const page = createStoredPage({ workspaceId: ctx.workspaceId, title: 'Tree' }, ctx.db)
    putJsonBody(ctx.db, page.id, [
      mk(page.id, { id: 'root', position: 'a', type: 'bullet-list-item' }),
      mk(page.id, { id: 'c1', parentId: 'root', position: 'a', type: 'bullet-list-item' }),
      mk(page.id, { id: 'c2', parentId: 'root', position: 'b', type: 'bullet-list-item' }),
      mk(page.id, { id: 'c3', parentId: 'root', position: 'c', type: 'bullet-list-item' }),
      mk(page.id, { id: 'tail', position: 'b' }),
    ])
    return { ...ctx, pageId: page.id }
  }

  it('inserts, updates and converts, persisting only what changed, and the JSON stays as it was', async () => {
    const { db, pageId } = await pageWithTree()
    const jsonBefore = JSON.stringify(body(db, pageId).blocks)
    insertPageBlock({ id: 'new1', pageId, type: 'paragraph', text: [{ t: 'hi' }] }, { db })
    updatePageBlock(pageId, 'new1', { text: [{ t: 'hello' }] }, { db })
    convertPageBlock(pageId, 'new1', 'heading', { level: 2 }, { db })
    const tree = getPageTree(pageId, { db })
    const n = tree.find((b) => b.id === 'new1')!
    expect(n.type).toBe('heading')
    expect(n.text).toEqual([{ t: 'hello' }])
    expect(tree.map((b) => b.id)).toEqual(['root', 'c1', 'c2', 'c3', 'tail', 'new1'])
    expect(JSON.stringify(body(db, pageId).blocks)).toBe(jsonBefore)
  })

  it('deleting a parent soft-deletes the subtree and restore returns the children in order', async () => {
    const { db, pageId } = await pageWithTree()
    deletePageBlock(pageId, 'root', { db, now: 500 })
    expect(getPageTree(pageId, { db }).map((b) => b.id)).toEqual(['tail'])
    const all = getPageTree(pageId, { db, includeDeleted: true })
    expect(all.filter((b) => b.deletedAt === 500).map((b) => b.id)).toEqual([
      'root',
      'c1',
      'c2',
      'c3',
    ])
    restorePageBlock(pageId, 'root', { db, now: 600 })
    expect(getPageTree(pageId, { db }).map((b) => b.id)).toEqual(['root', 'c1', 'c2', 'c3', 'tail'])
  })

  it('a child deleted earlier stays deleted after the parent is deleted and restored', async () => {
    const { db, pageId } = await pageWithTree()
    deletePageBlock(pageId, 'c2', { db, now: 100 })
    deletePageBlock(pageId, 'root', { db, now: 200 })
    restorePageBlock(pageId, 'root', { db, now: 300 })
    expect(getPageTree(pageId, { db }).map((b) => b.id)).toEqual(['root', 'c1', 'c3', 'tail'])
    expect(
      getPageTree(pageId, { db, includeDeleted: true }).find((b) => b.id === 'c2')!.deletedAt,
    ).toBe(100)
  })

  it('refuses block 20,001 with page-full, over-long text and over-large props', async () => {
    const { db, raw, pageId } = await pageWithTree()
    void raw
    const filler = []
    for (let i = 0; i < MAX_PAGE_BLOCKS - 5; i++)
      filler.push(mk(pageId, { id: `f${i}`, position: `z${String(i).padStart(6, '0')}`, text: [] }))
    getPageTree(pageId, { db })
    for (let i = 0; i < filler.length; i += 200)
      db.insert(workspaceBlocks)
        .values(
          filler.slice(i, i + 200).map((b) => ({
            id: b.id,
            pageId,
            parentId: null,
            type: 'paragraph',
            props: {},
            text: [],
            position: b.position,
            createdAt: 1,
            updatedAt: 1,
            deletedAt: null,
          })),
        )
        .run()
    expect(rows(db, pageId)).toHaveLength(MAX_PAGE_BLOCKS)
    const attempt = () => insertPageBlock({ id: 'one-too-many', pageId, type: 'paragraph' }, { db })
    expect(attempt).toThrow(BlockLimitError)
    expect(attempt).toThrow(/at most 20000/)
    expect(rows(db, pageId)).toHaveLength(MAX_PAGE_BLOCKS)
    expect(() =>
      updatePageBlock(pageId, 'tail', { text: [{ t: 'x'.repeat(100_001) }] }, { db }),
    ).toThrow(/over 100000 characters/)
    expect(() =>
      updatePageBlock(pageId, 'tail', { text: [{ t: 'x'.repeat(100_000) }] }, { db }),
    ).not.toThrow()
    // Props are capped by every registered type's schema, so only a legacy unsupported block can exceed 64 KB.
    db.update(workspaceBlocks)
      .set({ type: 'future', props: { blob: 'y'.repeat(70_000) } })
      .where(eq(workspaceBlocks.id, 'c1'))
      .run()
    expect(() => updatePageBlock(pageId, 'c1', { text: [{ t: 'z' }] }, { db })).toThrow(
      /props are over/,
    )
  })

  it('purgeDeletedBlocks removes only old deleted rows, leaves first, at most the limit per call', async () => {
    const { db, pageId } = await pageWithTree()
    deletePageBlock(pageId, 'root', { db, now: 100 })
    deletePageBlock(pageId, 'tail', { db, now: 900 })
    expect(purgeDeletedBlocks(500, 2, db)).toEqual({ removed: 2 })
    // Parent still stands while any child remains, so nothing is orphaned.
    expect(checkPageIntegrity(pageId, db)).toEqual([])
    expect(rows(db, pageId).some((r) => r.id === 'root')).toBe(true)
    expect(purgeDeletedBlocks(500, 500, db)).toEqual({ removed: 2 })
    expect(rows(db, pageId).map((r) => r.id)).toEqual(['tail'])
    expect(purgeDeletedBlocks(500, 500, db)).toEqual({ removed: 0 })
  })

  it('checkPageIntegrity reports a cycle, a missing parent and a duplicate position from raw rows', async () => {
    const { db, pageId } = await pageWithTree()
    getPageTree(pageId, { db })
    const base = {
      pageId,
      type: 'paragraph',
      props: {},
      text: [],
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    }
    db.insert(workspaceBlocks)
      .values([
        { ...base, id: 'cy1', parentId: 'cy2', position: 'a' },
        { ...base, id: 'cy2', parentId: 'cy1', position: 'a' },
        { ...base, id: 'orph', parentId: 'ghost', position: 'a' },
        { ...base, id: 'dup', parentId: null, position: 'a' },
      ])
      .run()
    const kinds = new Set(checkPageIntegrity(pageId, db).map((i) => i.kind))
    expect(kinds).toContain('cycle')
    expect(kinds).toContain('missing-parent')
    expect(kinds).toContain('duplicate-position')
  })

  it('loads a page through the page index (query plan)', async () => {
    const { db, raw, pageId } = await pageWithTree()
    getPageTree(pageId, { db })
    const plan = raw
      .prepare('EXPLAIN QUERY PLAN SELECT * FROM workspace_blocks WHERE page_id = ?')
      .all(pageId) as { detail: string }[]
    expect(plan.map((p) => p.detail).join(' ')).toMatch(
      /workspace_blocks(_page_parent_pos_idx|_page_deleted_idx)|PRIMARY KEY/,
    )
    expect(plan.map((p) => p.detail).join(' ')).not.toMatch(/SCAN workspace_blocks(?! USING)/)
  })

  it('writers of the JSON body drop the rows and clear the marker in the same step', async () => {
    const { db, pageId } = await pageWithTree()
    getPageTree(pageId, { db })
    expect(rows(db, pageId).length).toBeGreaterThan(0)
    invalidatePageBlocks(db, pageId)
    expect(rows(db, pageId)).toHaveLength(0)
    expect(body(db, pageId).blocksMigratedAt).toBeNull()
  })
})

describe('Markdown saves keep the ids of unchanged blocks', () => {
  it('keeps the id of an unchanged paragraph and the source_block_id of its links', async () => {
    const { db, workspaceId } = await setup()
    const { createStoredPage, updateStoredPage } = await import('../src/repos/pages')
    const { workspacePageLinks } = await import('../src/schema')
    const target = createStoredPage({ workspaceId, title: 'Target' }, db)
    const page = createStoredPage(
      { workspaceId, title: 'Src', markdown: 'First paragraph\n\nSee [[Target]] here\n\nLast' },
      db,
    )
    const ids = () =>
      (body(db, page.id).blocks as { id: string; text: { t: string }[] }[]).map((b) => b.id)
    const before = ids()
    const linksBefore = db
      .select()
      .from(workspacePageLinks)
      .where(eq(workspacePageLinks.sourcePageId, page.id))
      .all()
    expect(linksBefore.length).toBeGreaterThan(0)
    getPageTree(page.id, { db })
    updateStoredPage(
      page.id,
      workspaceId,
      { markdown: 'First paragraph\n\nSee [[Target]] here\n\nLast changed' },
      db,
    )
    const after = ids()
    expect(after).toHaveLength(3)
    expect(after.slice(0, 2)).toEqual(before.slice(0, 2))
    expect(after[2]).not.toBe(before[2])
    const linksAfter = db
      .select()
      .from(workspacePageLinks)
      .where(eq(workspacePageLinks.sourcePageId, page.id))
      .all()
    expect(linksAfter.map((l) => l.sourceBlockId)).toEqual(linksBefore.map((l) => l.sourceBlockId))
    expect(linksAfter.every((l) => l.targetPageId === target.id)).toBe(true)
    // The save cleared the copy; the next read copies the new body again.
    expect(rows(db, page.id)).toHaveLength(0)
    expect(body(db, page.id).blocksMigratedAt).toBeNull()
    expect(getPageTree(page.id, { db }).map((b) => b.id)).toEqual(after)
  })
})

describe('reuseBlockIds', () => {
  const P = 'page'
  const blk = (id: string, text: string, position: string, extra: Partial<Block> = {}) =>
    mk(P, { id, position, text: [{ t: text }], ...extra })
  const old = [blk('o1', 'alpha', 'a'), blk('o2', 'beta', 'b'), blk('o3', 'alpha', 'c')]

  it('keeps an id only when type, text and ordinal all match', () => {
    const out = reuseBlockIds(old, [
      blk('n1', 'alpha', 'a'),
      blk('n2', 'beta', 'b'),
      blk('n3', 'alpha', 'c'),
    ])
    expect(out.map((b) => b.id)).toEqual(['o1', 'o2', 'o3'])
  })

  it('gives a new id when only the ordinal differs (same type and text, moved)', () => {
    const out = reuseBlockIds(old, [blk('n1', 'beta', 'a'), blk('n2', 'alpha', 'b')])
    expect(out.map((b) => b.id)).toEqual(['n1', 'n2'])
  })

  it('gives a new id when only the text differs', () => {
    const out = reuseBlockIds(old, [blk('n1', 'alpha', 'a'), blk('n2', 'BETA', 'b')])
    expect(out.map((b) => b.id)).toEqual(['o1', 'n2'])
  })

  it('gives a new id when only the type differs', () => {
    const out = reuseBlockIds(old, [blk('n1', 'alpha', 'a', { type: 'heading' })])
    expect(out.map((b) => b.id)).toEqual(['n1'])
  })

  it('never hands one old id to two blocks and never reuses a deleted block', () => {
    const withDeleted = [...old, blk('gone', 'zzz', 'd', { deletedAt: 5 })]
    const out = reuseBlockIds(withDeleted, [blk('n1', 'alpha', 'a'), blk('n2', 'zzz', 'd')])
    expect(new Set(out.map((b) => b.id)).size).toBe(2)
    expect(out.map((b) => b.id)).toEqual(['o1', 'n2'])
  })

  it('children of a block that got a new id get new ids and point at the new parent', () => {
    const prev = [
      blk('p', 'parent', 'a', { type: 'bullet-list-item' }),
      blk('k', 'kid', 'a', { parentId: 'p', type: 'bullet-list-item' }),
    ]
    const next = [
      blk('np', 'changed', 'a', { type: 'bullet-list-item' }),
      blk('nk', 'kid', 'a', { parentId: 'np', type: 'bullet-list-item' }),
    ]
    const out = reuseBlockIds(prev, next)
    expect(out.map((b) => [b.id, b.parentId])).toEqual([
      ['np', null],
      ['nk', 'np'],
    ])
  })

  it('an adopted id (a new block carrying a live id) keeps that id, createdAt and parent, whatever its text', () => {
    const prev = [blk('o1', 'alpha', 'a'), blk('o2', 'beta', 'b')]
    const out = reuseBlockIds(prev, [blk('o2', 'beta edited', 'a'), blk('n2', 'alpha', 'b')])
    expect(out.map((b) => b.id)).toEqual(['o2', 'n2'])
    expect(out[0].createdAt).toBe(prev[1].createdAt)
  })

  it('an adopted id is not offered to another block by the text and ordinal rule', () => {
    const prev = [blk('o1', 'alpha', 'a'), blk('o2', 'beta', 'b')]
    const out = reuseBlockIds(prev, [blk('n1', 'alpha', 'a'), blk('o1', 'moved', 'b')])
    expect(out.map((b) => b.id)).toEqual(['n1', 'o1'])
    expect(new Set(out.map((b) => b.id)).size).toBe(2)
  })

  it('an adopted id never reuses a deleted block id', () => {
    const prev = [blk('o1', 'alpha', 'a'), blk('gone', 'zzz', 'b', { deletedAt: 5 })]
    const out = reuseBlockIds(prev, [blk('o1', 'alpha', 'a'), blk('gone', 'zzz', 'b')])
    expect(out.map((b) => b.id)).toEqual(['o1', 'gone'])
    expect(out[1].createdAt).not.toBe(prev[1].createdAt)
  })
})

/**
 * The epoch on block rows, in both directions (#7990).
 *
 * This writer is the one that names the epoch itself: `applyOp` reads it (`epochForPage`,
 * `blocks.ts:90`) and hands it to `blockToRow`, so the first assertion below would pass with both
 * triggers dropped. It proves the writer reads the current epoch, which is a different claim from
 * "the trigger filled the column", and it is the claim that matters for blocks because a row with a
 * stated epoch is exactly the case the trigger is written to leave alone.
 *
 * The second assertion is the trigger's own claim: both block triggers are guarded on
 * `NEW.vault_epoch = 1` (`622-vault-content-epoch.ts`), so a row that states another epoch keeps it.
 * Remove that guard and the restore case below loses the epoch it came with.
 */
describe('the epoch on block rows (#7990)', () => {
  it('carries the epoch in force, and leaves an epoch the writer states alone', async () => {
    const ctx = await setup()
    const { createStoredPage } = await import('../src/repos/pages')
    const { bumpEpoch } = await import('../src/repos/workspace-vault-epochs')
    const page = createStoredPage({ workspaceId: ctx.workspaceId, title: 'Epoch' }, ctx.db)
    const bumped = bumpEpoch(
      {
        workspaceId: ctx.workspaceId,
        actorId: 'me',
        reason: 'rotation',
        at: new Date().toISOString(),
      },
      { db: ctx.db },
    )

    insertPageBlock({ id: 'stamped', pageId: page.id, type: 'paragraph', text: [{ t: 'hi' }] }, {
      db: ctx.db,
    })
    const stamped = rows(ctx.db, page.id).find((r) => r.id === 'stamped')!
    expect(stamped.vaultEpoch).toBe(bumped.epoch)

    // A restore that knows which epoch its content belongs to says so, and keeps its answer.
    ctx.db
      .insert(workspaceBlocks)
      .values({ ...stamped, id: 'stated', vaultEpoch: 7 })
      .run()
    expect(rows(ctx.db, page.id).find((r) => r.id === 'stated')!.vaultEpoch).toBe(7)
  })
})
