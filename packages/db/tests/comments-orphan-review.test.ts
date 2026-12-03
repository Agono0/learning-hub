/**
 * The orphaned-thread review list (spec PGS-311), repository level.
 *
 * A thread whose anchored text an edit removed is never deleted on its own: it waits with its quote
 * until a reader reanchors it. This covers the list that surface reads, the workspace boundary, and
 * the round trip back to a live anchor.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  createCommentThread,
  getCommentThread,
  initDb,
  listOrphanedThreads,
  markCommentThreadOrphan,
  reanchorCommentThread,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'

let db: LearningHubDB
let workspaceId: string
let pageId: string

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'orphans-')), 'db.sqlite') })
  setDb(db)
  workspaceId = createPageWorkspace('Review', db).id
  pageId = createStoredPage({ workspaceId, title: 'Cell biology', markdown: '' }, db).id
})

function thread(id: string, quote = 'mitosis') {
  return createCommentThread(
    {
      id,
      workspaceId,
      pageId,
      blockId: 'b1',
      startOffset: 0,
      endOffset: quote.length,
      quote,
      createdBy: 'reader',
    },
    { db, now: 1_000 },
  )
}

describe('the orphaned-thread review list', () => {
  it('lists an orphan with its page title and quote, and nothing else', () => {
    thread('t-live')
    thread('t-orphan', 'the spindle checkpoint')
    markCommentThreadOrphan({ id: 't-orphan', workspaceId }, { db, now: 5_000 })

    const orphans = listOrphanedThreads({ workspaceId }, { db })
    expect(orphans).toHaveLength(1)
    expect(orphans[0]).toMatchObject({
      id: 't-orphan',
      pageId,
      pageTitle: 'Cell biology',
      quote: 'the spindle checkpoint',
      orphanedAt: 5_000,
    })
  })

  it('keeps the thread after a reanchor clears the mark, and drops it from the list', () => {
    thread('t-orphan')
    markCommentThreadOrphan({ id: 't-orphan', workspaceId }, { db, now: 5_000 })
    expect(listOrphanedThreads({ workspaceId }, { db })).toHaveLength(1)

    const moved = reanchorCommentThread(
      { id: 't-orphan', workspaceId, blockId: 'b9', startOffset: 12, endOffset: 19 },
      { db },
    )
    expect(moved).toMatchObject({
      id: 't-orphan',
      blockId: 'b9',
      startOffset: 12,
      endOffset: 19,
      orphanedAt: null,
      quote: 'mitosis',
    })
    expect(listOrphanedThreads({ workspaceId }, { db })).toHaveLength(0)
  })

  it('does not list another workspace\u2019s orphans', () => {
    thread('t-orphan')
    markCommentThreadOrphan({ id: 't-orphan', workspaceId }, { db, now: 5_000 })
    const other = createPageWorkspace('Elsewhere', db).id
    expect(listOrphanedThreads({ workspaceId: other }, { db })).toHaveLength(0)
    expect(listOrphanedThreads({ workspaceId }, { db })).toHaveLength(1)
  })

  it('refuses to reanchor a thread through another workspace', () => {
    thread('t-orphan')
    markCommentThreadOrphan({ id: 't-orphan', workspaceId }, { db, now: 5_000 })
    const other = createPageWorkspace('Elsewhere', db).id
    const moved = reanchorCommentThread(
      { id: 't-orphan', workspaceId: other, blockId: 'b9', startOffset: 12, endOffset: 19 },
      { db },
    )
    expect(moved).toBeNull()
    const untouched = getCommentThread({ id: 't-orphan', workspaceId }, { db })
    expect(untouched?.orphanedAt).toBe(5_000)
    expect(untouched?.blockId).not.toBe('b9')
  })

  it('marks an orphan only once, so a second edit does not move its timestamp', () => {
    thread('t-orphan')
    expect(markCommentThreadOrphan({ id: 't-orphan', workspaceId }, { db, now: 5_000 })).toBe(true)
    expect(markCommentThreadOrphan({ id: 't-orphan', workspaceId }, { db, now: 9_000 })).toBe(false)
    const [orphan] = listOrphanedThreads({ workspaceId }, { db })
    expect(orphan?.orphanedAt).toBe(5_000)
  })

  it('refuses to mark a thread orphaned through another workspace', () => {
    thread('t-orphan')
    const other = createPageWorkspace('Elsewhere', db).id
    expect(markCommentThreadOrphan({ id: 't-orphan', workspaceId: other }, { db, now: 5_000 })).toBe(
      false,
    )
    expect(getCommentThread({ id: 't-orphan', workspaceId }, { db })?.orphanedAt).toBeNull()
    expect(markCommentThreadOrphan({ id: 't-orphan', workspaceId }, { db, now: 5_000 })).toBe(true)
  })
})
