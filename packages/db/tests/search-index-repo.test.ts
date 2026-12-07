/**
 * The search index writer (spec 09 COL-122): the local edit is indexed inside the two second
 * window, a failed index write leaves the content write alone and is recorded, and a page's rows
 * follow its blocks so a removed block stops being findable.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sql } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  INDEX_WRITE_WINDOW_MS,
  indexedWithinWindow,
} from '@learning-hub/core/search/index-freshness'
import {
  dumpIndex,
  indexPage,
  indexablePageIds,
  readIndexState,
  readPageIndex,
  reindexPage,
  searchIndex,
} from '../src/repos/search-index'
import { deletePageBlock, readPageBlocks, updatePageBlock } from '../src/repos/blocks'
import { createStoredPage, listStoredPages } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'

let db: Awaited<ReturnType<typeof import('../src/index').initDb>>
let workspaceId: string
let pageId: string

beforeAll(async () => {
  const { initDb } = await import('../src/index')
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'search-index-')), 'db.sqlite') })
  workspaceId = createPageWorkspace('Index', db).id
  pageId = createPage('The pemmican marker sits in this block.')
})

/** A fresh page, so each writer case starts from its own blocks. */
function createPage(markdown: string): string {
  return createStoredPage({ workspaceId, title: `Page ${Math.random()}`, markdown }).id
}

describe('the writer', () => {
  it('indexes a local edit inside the two second window', () => {
    const writtenAtMs = Date.now()
    const result = reindexPage({ pageId, workspaceId, nowMs: Date.now() }, db)
    expect(result.ok).toBe(true)
    expect(indexedWithinWindow({ writtenAtMs, indexedAtMs: Date.now() })).toBe(true)
    expect(INDEX_WRITE_WINDOW_MS).toBe(2_000)
    expect(searchIndex({ workspaceId, query: 'pemmican' }, db).length).toBeGreaterThan(0)
  })

  it('drops the rows of a block that is gone', () => {
    const id = createPage('The pemmican marker sits in this block.')
    reindexPage({ pageId: id, workspaceId, nowMs: Date.now() }, db)
    const block = readPageBlocks(id, db).find((b) => b.deletedAt === null && b.text.length > 0)!
    const before = readPageIndex({ pageId: id }, db).length
    deletePageBlock(id, block.id, { db })
    reindexPage({ pageId: id, workspaceId, nowMs: Date.now() }, db)
    expect(readPageIndex({ pageId: id }, db).length).toBeLessThan(before)
  })

  it('rewrites the row of a block whose text changes', () => {
    const id = createPage('The pemmican marker sits in this block.')
    reindexPage({ pageId: id, workspaceId, nowMs: Date.now() }, db)
    const block = readPageBlocks(id, db).find((b) => b.deletedAt === null && b.text.length > 0)!
    updatePageBlock(id, block.id, { text: [{ t: 'krummhorn marker' }] }, { db })
    reindexPage({ pageId: id, workspaceId, nowMs: Date.now() }, db)
    const onThisPage = (query: string) =>
      searchIndex({ workspaceId, query }, db).filter((row) => row.pageId === id)
    expect(onThisPage('krummhorn')).toHaveLength(1)
    expect(onThisPage('pemmican')).toHaveLength(0)
  })

  it('lists the live pages of a workspace in a stable order', () => {
    const ids = indexablePageIds(workspaceId, db)
    expect(ids).toEqual([...ids].sort())
    expect(ids).toContain(pageId)
  })
})

/**
 * Its own database: this case drops `page_search_index` to make the index write fail, and doing that
 * on the shared file left every later test reading a table that was gone - a landmine that only
 * showed itself when a case was added after it (#5173 follow-up). A test that removes schema does it
 * somewhere disposable.
 */
/**
 * Its own database: this case drops `page_search_index` to make the index write fail, and doing that
 * on the shared file left every later test reading a table that was gone - a landmine that only
 * showed itself when a case was added after it (#5173 follow-up). A test that removes schema does it
 * somewhere disposable, and puts the shared database back afterwards because `initDb` installs the
 * instance it opens as the process default.
 */
describe('a failed index write', () => {
  it('leaves the content write successful and records the failure', async () => {
    const { initDb, setDb } = await import('../src/index')
    const scratch = await initDb({
      path: join(mkdtempSync(join(tmpdir(), 'search-index-fail-')), 'db.sqlite'),
    })
    try {
      const scratchWorkspace = createPageWorkspace('Scratch', scratch).id
      const nowMs = Date.now()
      scratch.run(sql`DROP TABLE page_search_index`)
      const fresh = createStoredPage(
        {
          workspaceId: scratchWorkspace,
          title: 'Still saved',
          markdown: 'The content survives a failed index write.',
        },
        scratch,
      )
      const result = indexPage(
        {
          pageId: fresh.id,
          workspaceId: scratchWorkspace,
          entries: [{ blockId: 'b1', kind: 'block', text: 'x' }],
          nowMs,
        },
        scratch,
      )
      expect(result.ok).toBe(false)
      expect(readIndexState(scratch).lastError).toBeTruthy()
      // The content the failed index write was covering is still there.
      expect(
        listStoredPages(scratchWorkspace, false, scratch).some((page) => page.id === fresh.id),
      ).toBe(true)
      expect(readPageBlocks(fresh.id, scratch).length).toBeGreaterThan(0)
    } finally {
      setDb(db)
    }
  })
})

/**
 * `dumpIndex` is the caller-less read from #5173: it takes no caller and filters on nothing, because
 * the job it exists for is comparing two rebuilds of the whole index. This pins that shape - rows
 * from two workspaces come back in one call - so a caller that adds a workspace filter has to change
 * this test on purpose.
 *
 * It reads the shared database on purpose: this describe runs after the failed-write case, so a pass
 * here is also the check that the drop no longer leaves the table missing.
 */
describe('dumpIndex, the caller-less read', () => {
  it("returns every workspace's rows in one call, ordered by page and block", () => {
    const second = createPageWorkspace('Second', db).id
    const mine = createPage('The pemmican marker in the first workspace.')
    const theirs = createStoredPage(
      {
        workspaceId: second,
        title: 'Elsewhere',
        markdown: 'The pemmican marker in the second workspace.',
      },
      db,
    ).id
    expect(reindexPage({ pageId: mine, workspaceId, nowMs: Date.now() }, db).ok).toBe(true)
    expect(reindexPage({ pageId: theirs, workspaceId: second, nowMs: Date.now() }, db).ok).toBe(
      true,
    )
    const rows = dumpIndex(db)
    const pageIds = [...new Set(rows.map((row) => row.pageId))]
    expect(pageIds).toEqual(expect.arrayContaining([mine, theirs]))
    // Stable order, which is what makes two dumps comparable.
    expect(pageIds).toEqual([...pageIds].sort())
  })
})
