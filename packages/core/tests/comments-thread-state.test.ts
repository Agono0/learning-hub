import { describe, expect, it } from 'vitest'
import type { Anchor, CommentRecord, Thread } from '../src/comments/anchor'
import {
  bulkResolve,
  bulkResolveCandidates,
  filterThreads,
  markerVisible,
  recallFilter,
  rememberFilter,
  reopenThread,
  replyToThread,
  resolveThread,
  type FilterMemory,
} from '../src/comments/thread-state'

const anchor: Anchor = { blockId: 'b1', startOffset: 0, endOffset: 4, quote: 'text' }

function comment(id: string, authorId: string, createdAt = 1): CommentRecord {
  return { id, threadId: 't1', body: id, authorId, createdAt, editedAt: null, deletedAt: null }
}

function thread(id: string, authorId = 'u1', overrides: Partial<Thread> = {}): Thread {
  return {
    id,
    pageId: 'p1',
    anchor,
    createdAt: 1,
    resolvedAt: null,
    resolvedBy: null,
    orphanedAt: null,
    comments: [comment(`${id}-c1`, authorId)],
    ...overrides,
  }
}

describe('resolve', () => {
  it('records who resolved it and when, and hides the marker', () => {
    const result = resolveThread({ thread: thread('t1'), actorId: 'u2', canComment: true, at: 50 })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.thread.resolvedAt).toBe(50)
    expect(result.thread.resolvedBy).toBe('u2')
    expect(markerVisible(result.thread)).toBe(false)
    expect(result.activity).toEqual({
      kind: 'comment.resolved',
      threadId: 't1',
      actorId: 'u2',
      at: 50,
    })
  })

  it('refuses without comment rights and on an already resolved thread', () => {
    expect(
      resolveThread({ thread: thread('t1'), actorId: 'u2', canComment: false, at: 1 }),
    ).toEqual({ ok: false, key: 'comments.resolve.forbidden' })
    const resolved = thread('t1', 'u1', { resolvedAt: 5, resolvedBy: 'u1' })
    expect(resolveThread({ thread: resolved, actorId: 'u2', canComment: true, at: 6 })).toEqual({
      ok: false,
      key: 'comments.resolve.already',
    })
  })
})

describe('reopen', () => {
  it('clears the resolver and puts the marker back', () => {
    const resolved = thread('t1', 'u1', { resolvedAt: 5, resolvedBy: 'u1' })
    const result = reopenThread({ thread: resolved, actorId: 'u2', canComment: true, at: 9 })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.thread.resolvedAt).toBeNull()
    expect(result.thread.resolvedBy).toBeNull()
    expect(markerVisible(result.thread)).toBe(true)
    expect(result.activity.kind).toBe('comment.reopened')
  })

  it('refuses an open thread and a person without comment rights', () => {
    expect(reopenThread({ thread: thread('t1'), actorId: 'u2', canComment: true, at: 1 })).toEqual({
      ok: false,
      key: 'comments.reopen.not-resolved',
    })
    const resolved = thread('t1', 'u1', { resolvedAt: 5, resolvedBy: 'u1' })
    expect(reopenThread({ thread: resolved, actorId: 'u2', canComment: false, at: 6 })).toEqual({
      ok: false,
      key: 'comments.reopen.forbidden',
    })
  })
})

describe('a reply reopens a resolved thread', () => {
  it('reopens it and logs the reopen', () => {
    const resolved = thread('t1', 'u1', { resolvedAt: 5, resolvedBy: 'u1' })
    const result = replyToThread({
      thread: resolved,
      comment: comment('t1-c2', 'u2', 10),
      at: 10,
    })
    expect(result.thread.resolvedAt).toBeNull()
    expect(result.thread.comments).toHaveLength(2)
    expect(result.activity).toEqual({
      kind: 'comment.reopened',
      threadId: 't1',
      actorId: 'u2',
      at: 10,
    })
  })

  it('logs nothing when the thread was already open', () => {
    const result = replyToThread({
      thread: thread('t1'),
      comment: comment('t1-c2', 'u2', 10),
      at: 10,
    })
    expect(result.activity).toBeNull()
    expect(result.thread.comments).toHaveLength(2)
  })
})

describe('panel filter', () => {
  const threads = [
    thread('open-mine', 'u1'),
    thread('open-other', 'u2'),
    thread('resolved-mine', 'u1', { resolvedAt: 5, resolvedBy: 'u1' }),
    thread('mentioned', 'u2'),
  ]

  it('filters open, resolved, mine and mentions', () => {
    const mentionedThreadIds = ['mentioned']
    const base = { threads, viewerId: 'u1', mentionedThreadIds }
    expect(filterThreads({ ...base, filter: 'open' }).map((t) => t.id)).toEqual([
      'open-mine',
      'open-other',
      'mentioned',
    ])
    expect(filterThreads({ ...base, filter: 'resolved' }).map((t) => t.id)).toEqual([
      'resolved-mine',
    ])
    expect(filterThreads({ ...base, filter: 'mine' }).map((t) => t.id)).toEqual([
      'open-mine',
      'resolved-mine',
    ])
    expect(filterThreads({ ...base, filter: 'mentions' }).map((t) => t.id)).toEqual(['mentioned'])
  })

  it('remembers the filter per page for the session and defaults to open', () => {
    const memory: FilterMemory = new Map()
    expect(recallFilter(memory, 'p1')).toBe('open')
    rememberFilter(memory, 'p1', 'resolved')
    expect(recallFilter(memory, 'p1')).toBe('resolved')
    expect(recallFilter(memory, 'p2')).toBe('open')
  })
})

describe('bulk resolve', () => {
  const threads = [
    thread('mine-1', 'u1'),
    thread('mine-2', 'u1'),
    thread('other', 'u2'),
    thread('already', 'u1', { resolvedAt: 5, resolvedBy: 'u1' }),
  ]

  it('offers only the open threads the person authored', () => {
    expect(bulkResolveCandidates(threads, 'u1').map((t) => t.id)).toEqual(['mine-1', 'mine-2'])
  })

  it('asks for confirmation with the count before resolving', () => {
    const result = bulkResolve({
      threads,
      viewerId: 'u1',
      canComment: true,
      at: 20,
      confirmed: false,
    })
    expect(result).toEqual({
      needsConfirm: true,
      confirm: { count: 2, threadIds: ['mine-1', 'mine-2'], key: 'comments.bulk.confirm' },
    })
  })

  it('resolves the own threads and refuses the rest after confirmation', () => {
    const result = bulkResolve({
      threads,
      viewerId: 'u1',
      canComment: true,
      at: 20,
      confirmed: true,
    })
    if (!('resolved' in result)) throw new Error('expected resolved threads')
    expect(result.resolved.map((t) => t.id)).toEqual(['mine-1', 'mine-2'])
    expect(result.activity).toHaveLength(2)
    expect(result.refused).toBe(1)
  })

  it('refuses bulk resolve without comment rights', () => {
    const result = bulkResolve({
      threads,
      viewerId: 'u1',
      canComment: false,
      at: 20,
      confirmed: true,
    })
    expect(result).toEqual({ error: 'forbidden' })
  })
})
