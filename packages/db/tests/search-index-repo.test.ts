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

describe('a failed index write', () => {
  it('leaves the content write successful and records the failure', () => {
    const nowMs = Date.now()
    db.run(sql`DROP TABLE page_search_index`)
    const fresh = createStoredPage({
      workspaceId,
      title: 'Still saved',
      markdown: 'The content survives a failed index write.',
    })
    const result = indexPage(
      {
        pageId: fresh.id,
        workspaceId,
        entries: [{ blockId: 'b1', kind: 'block', text: 'x' }],
        nowMs,
      },
      db,
    )
    expect(result.ok).toBe(false)
    expect(readIndexState(db).lastError).toBeTruthy()
    // The content the failed index write was covering is still there.
    expect(listStoredPages(workspaceId, false, db).some((page) => page.id === fresh.id)).toBe(true)
    expect(readPageBlocks(fresh.id, db).length).toBeGreaterThan(0)
  })
})
