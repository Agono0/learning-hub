/** Migration 396, comment moderation and comment reactions (spec 09 COL-026, COL-027). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { COMMENT_EDIT_WINDOW_MS } from '@learning-hub/core/comments/index'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import {
  addThreadComment,
  createCommentThread,
  editCommentBody,
  getCommentWorkspace,
  hideComment,
  initDb,
  listCommentReactions,
  listCommentReports,
  reactToComment,
  reportComment,
  setDb,
  unhideComment,
  type LearningHubDB,
} from '../src/index'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'

let db: LearningHubDB
let workspaceId: string
let commentId: string

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'cmod-')), 'db.sqlite') })
  setDb(db)
  workspaceId = createPageWorkspace('Moderation', db).id
  const page = createStoredPage({ workspaceId, title: 'Plans', markdown: '' }, db)
  const thread = createCommentThread(
    {
      id: 't1',
      workspaceId,
      pageId: page.id,
      blockId: 'b1',
      startOffset: 0,
      endOffset: 3,
      quote: 'One',
      createdBy: 'local',
    },
    { db, now: 1_000 },
  )
  commentId = addThreadComment(
    { id: 'c1', threadId: thread.id, body: 'first body', authorId: 'local' },
    { db, now: 1_000 },
  ).comment.id
})

describe('396 comment moderation and reactions', () => {
  it('is registered once, in numeric order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 396)).toHaveLength(1)
  })

  it('edits inside the window and keeps the previous body', () => {
    const inside = editCommentBody(
      { id: commentId, actorId: 'local', body: 'second body' },
      { db, now: 1_000 + 60_000 },
    )
    expect(inside.ok).toBe(true)
    if (!inside.ok) return
    expect(inside.comment.body).toBe('second body')
    expect(inside.comment.previousVersions).toEqual([{ body: 'first body', editedAt: 61_000 }])
    const late = editCommentBody(
      { id: commentId, actorId: 'local', body: 'third body' },
      { db, now: 1_000 + COMMENT_EDIT_WINDOW_MS + 1 },
    )
    expect(late).toEqual({ ok: false, key: 'comments.edit.window-closed' })
  })

  it('refuses an edit by someone else', () => {
    const res = editCommentBody({ id: commentId, actorId: 'other', body: 'x' }, { db, now: 2_000 })
    expect(res).toEqual({ ok: false, key: 'comments.edit.forbidden' })
  })

  it('hides with a reason, keeps it reversible, and reports separately', () => {
    expect(
      hideComment({ id: commentId, hiddenBy: 'local', reason: 'meh', canWrite: true }, { db }),
    ).toEqual({ ok: false, key: 'comments.hide.reason' })
    expect(
      hideComment(
        { id: commentId, hiddenBy: 'local', reason: 'spam', canWrite: true },
        { db, now: 5 },
      ),
    ).toEqual({ ok: true })
    expect(unhideComment(commentId, { db })).toBe(true)
    const report = reportComment(
      { id: commentId, reportId: 'rep1', reporterId: 'other', reason: 'abuse' },
      { db, now: 7 },
    )
    expect(report).toEqual({ ok: true, reportId: 'rep1' })
    expect(listCommentReports(commentId, { db })).toHaveLength(1)
    expect(getCommentWorkspace(commentId, { db })).toBe(workspaceId)
  })

  it('toggles a reaction and refuses one on a hidden comment', () => {
    const on = reactToComment(
      { commentId, userId: 'local', emoji: '👍', canReact: true },
      { db, now: 10 },
    )
    expect(on).toEqual({ ok: true, action: 'added', notifyAuthor: false })
    const off = reactToComment(
      { commentId, userId: 'local', emoji: '👍', canReact: true },
      { db, now: 11 },
    )
    expect(off).toEqual({ ok: true, action: 'removed', notifyAuthor: false })
    expect(listCommentReactions([commentId], { db })).toHaveLength(0)
    hideComment({ id: commentId, hiddenBy: 'local', reason: 'abuse', canWrite: true }, { db })
    expect(
      reactToComment({ commentId, userId: 'local', emoji: '👍', canReact: true }, { db }),
    ).toEqual({ ok: false, key: 'comments.reaction.forbidden' })
  })
})
