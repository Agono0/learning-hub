/**
 * Thread writes are scoped to the caller's workspace, at the repository.
 *
 * Knowing a thread id must not be enough to resolve, reopen, orphan or reanchor a thread that lives
 * in another workspace. Each write is tried through the wrong workspace first, with the row read back
 * to prove nothing changed, then through the right one.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  createCommentThread,
  findCommentThreadAnywhere,
  initDb,
  markCommentThreadOrphan,
  reanchorCommentThread,
  reopenCommentThread,
  resolveCommentThread,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'

let db: LearningHubDB
let home: string
let other: string

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'thread-scope-')), 'db.sqlite') })
  setDb(db)
  home = createPageWorkspace('Home', db).id
  other = createPageWorkspace('Other', db).id
  const pageId = createStoredPage({ workspaceId: home, title: 'Page', markdown: '' }, db).id
  createCommentThread(
    {
      id: 't1',
      workspaceId: home,
      pageId,
      blockId: 'b1',
      startOffset: 0,
      endOffset: 4,
      quote: 'text',
      createdBy: 'reader',
    },
    { db, now: 1_000 },
  )
})

const read = () => findCommentThreadAnywhere('t1', { db })!

describe('thread writes carry the workspace', () => {
  it('does not resolve a thread through another workspace', () => {
    expect(resolveCommentThread({ id: 't1', workspaceId: other, actorId: 'x' }, { db })).toBeNull()
    expect(read().resolvedAt).toBeNull()
    expect(
      resolveCommentThread({ id: 't1', workspaceId: home, actorId: 'x' }, { db, now: 9 }),
    ).toMatchObject({ resolvedAt: 9 })
  })

  it('does not reopen a thread through another workspace', () => {
    resolveCommentThread({ id: 't1', workspaceId: home, actorId: 'x' }, { db, now: 9 })
    expect(reopenCommentThread({ id: 't1', workspaceId: other }, { db })).toBeNull()
    expect(read().resolvedAt).toBe(9)
    expect(reopenCommentThread({ id: 't1', workspaceId: home }, { db })?.resolvedAt).toBeNull()
  })

  it('does not orphan a thread through another workspace', () => {
    expect(markCommentThreadOrphan({ id: 't1', workspaceId: other }, { db, now: 5 })).toBe(false)
    expect(read().orphanedAt).toBeNull()
    expect(markCommentThreadOrphan({ id: 't1', workspaceId: home }, { db, now: 5 })).toBe(true)
  })

  it('does not reanchor a thread through another workspace', () => {
    const move = { id: 't1', blockId: 'b9', startOffset: 1, endOffset: 3 }
    expect(reanchorCommentThread({ ...move, workspaceId: other }, { db })).toBeNull()
    expect(read()).toMatchObject({ blockId: 'b1', startOffset: 0, endOffset: 4 })
    expect(reanchorCommentThread({ ...move, workspaceId: home }, { db })).toMatchObject({
      blockId: 'b9',
    })
  })
})
