/** Migration 395 and the comment inbox repository (spec 09 COL-029). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { commentThreads, workspacePages } from '../src/schema'
import {
  addThreadComment,
  createCommentThread,
  initDb,
  listAllInboxEntries,
  listCommentInbox,
  listWatchedCommentPages,
  markCommentInboxRead,
  markCommentThreadsRead,
  setDb,
  unwatchCommentPage,
  watchCommentPage,
  type LearningHubDB,
} from '../src/index'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'

const ME = 'local'
let db: LearningHubDB
let workspaceId: string

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'cinbox-')), 'db.sqlite') })
  setDb(db)
  workspaceId = createPageWorkspace('Inbox', db).id
})

function page(title: string) {
  return createStoredPage({ workspaceId, title, markdown: '' }, db)
}

function thread(pageId: string, over: Partial<Parameters<typeof createCommentThread>[0]> = {}) {
  return createCommentThread(
    {
      id: over.id ?? `t-${Math.random().toString(36).slice(2, 8)}`,
      workspaceId,
      pageId,
      blockId: 'b1',
      startOffset: 0,
      endOffset: 4,
      quote: 'word',
      createdBy: over.createdBy ?? 'someone',
      ...over,
    },
    { db, now: 1_000 },
  )
}

function comment(threadId: string, over: Partial<Parameters<typeof addThreadComment>[0]> = {}) {
  return addThreadComment(
    {
      id: `c-${Math.random().toString(36).slice(2, 8)}`,
      threadId,
      body: over.body ?? 'a note',
      authorId: over.authorId ?? 'someone',
      replyToId: null,
      mentionedUserIds: over.mentionedUserIds,
    },
    { db, now: 2_000 },
  )
}

describe('395 comment inbox', () => {
  it('is registered once, in numeric order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 395)).toHaveLength(1)
  })

  it('lists a thread where I am mentioned, with the newest comment as the preview', () => {
    const p = page('Plans')
    const t = thread(p.id)
    comment(t.id, { body: 'first' })
    comment(t.id, { body: 'second @local', mentionedUserIds: [ME] })
    const inbox = listCommentInbox({ workspaceId, viewerId: ME }, { db })
    expect(inbox.total).toBe(1)
    const [row] = inbox.entries
    expect(row!.pageTitle).toBe('Plans')
    expect(row!.preview).toBe('second @local')
    expect(row!.commentCount).toBe(2)
    expect(row!.memberships).toContain('mentions')
    expect(row!.unread).toBe(true)
    expect(inbox.unread).toBe(1)
  })

  it('filters to mine, replies and resolved', () => {
    const p = page('Plans')
    const mine = thread(p.id, { createdBy: ME })
    comment(mine.id, { authorId: 'someone', body: 'reply to yours' })
    const resolved = thread(p.id, { createdBy: ME })
    comment(resolved.id, { authorId: ME })
    db.update(commentThreads)
      .set({ resolvedAt: 2_500, resolvedBy: ME })
      .where(eq(commentThreads.id, resolved.id))
      .run()
    const replies = listCommentInbox({ workspaceId, viewerId: ME, filter: 'replies' }, { db })
    expect(replies.entries.map((e) => e.facts.threadId)).toEqual([mine.id])
    const mineOnly = listCommentInbox({ workspaceId, viewerId: ME, filter: 'mine' }, { db })
    expect(mineOnly.total).toBe(2)
    const resolvedOnly = listCommentInbox({ workspaceId, viewerId: ME, filter: 'resolved' }, { db })
    expect(resolvedOnly.entries.map((e) => e.facts.threadId)).toEqual([resolved.id])
  })

  it('marks one thread read and clears the whole inbox without deleting anything', () => {
    const p = page('Plans')
    const t1 = thread(p.id)
    const t2 = thread(p.id)
    comment(t1.id, { mentionedUserIds: [ME] })
    comment(t2.id, { mentionedUserIds: [ME] })
    expect(listCommentInbox({ workspaceId, viewerId: ME }, { db }).unread).toBe(2)
    markCommentThreadsRead(ME, [t1.id], { db, now: 3_000 })
    const after = listCommentInbox({ workspaceId, viewerId: ME }, { db })
    expect(after.unread).toBe(1)
    expect(after.entries.find((e) => e.facts.threadId === t1.id)!.unread).toBe(false)
    markCommentInboxRead(ME, workspaceId, { db, now: 4_000 })
    const cleared = listCommentInbox({ workspaceId, viewerId: ME }, { db })
    expect(cleared.unread).toBe(0)
    expect(cleared.total).toBe(2)
  })

  it('adds a watched page’s threads under all and drops them on unwatch', () => {
    const p = page('Watched')
    const t = thread(p.id)
    comment(t.id)
    expect(listCommentInbox({ workspaceId, viewerId: ME }, { db }).total).toBe(0)
    watchCommentPage(ME, p.id, { db, now: 500 })
    expect(listWatchedCommentPages(ME, workspaceId, { db })).toEqual([p.id])
    expect(listCommentInbox({ workspaceId, viewerId: ME }, { db }).total).toBe(1)
    unwatchCommentPage(ME, p.id, { db })
    expect(listCommentInbox({ workspaceId, viewerId: ME }, { db }).total).toBe(0)
  })

  it('drops threads on deleted pages and pages at 50', () => {
    const p = page('Gone')
    for (let i = 0; i < 55; i += 1) {
      const t = thread(p.id, { id: `t${i}` })
      comment(t.id, { mentionedUserIds: [ME] })
    }
    const first = listCommentInbox({ workspaceId, viewerId: ME }, { db })
    expect(first.entries).toHaveLength(50)
    expect(first.hasMore).toBe(true)
    const rest = listCommentInbox({ workspaceId, viewerId: ME, offset: 50 }, { db })
    expect(rest.entries).toHaveLength(5)
    expect(rest.hasMore).toBe(false)
    db.update(workspacePages).set({ deletedAt: 9_000 }).where(eq(workspacePages.id, p.id)).run()
    expect(listCommentInbox({ workspaceId, viewerId: ME }, { db }).total).toBe(0)
  })
})
