import { describe, expect, it } from 'vitest'
import {
  MAX_COMMENT_CHARS,
  MAX_QUOTE_CHARS,
  MAX_THREAD_COMMENTS,
  anchorCovers,
  anchorsOverlap,
  canAddComment,
  canDeleteComment,
  canEditComment,
  codePointLength,
  commentView,
  createAnchor,
  deleteComment,
  editComment,
  layerThreads,
  markerColor,
  openThread,
  validateCommentBody,
  type CommentRecord,
  type Thread,
} from '../src/comments/anchor'

function comment(id: string, overrides: Partial<CommentRecord> = {}): CommentRecord {
  return {
    id,
    threadId: 't1',
    body: 'hello',
    authorId: 'u1',
    createdAt: 1000,
    editedAt: null,
    deletedAt: null,
    ...overrides,
  }
}

function thread(overrides: Partial<Thread> = {}): Thread {
  return {
    id: 't1',
    pageId: 'p1',
    anchor: { blockId: 'b1', startOffset: 2, endOffset: 6, quote: 'text' },
    createdAt: 1000,
    resolvedAt: null,
    resolvedBy: null,
    orphanedAt: null,
    comments: [comment('c1')],
    ...overrides,
  }
}

describe('anchor', () => {
  it('stores block id, code point offsets and the quote', () => {
    const result = createAnchor({ blockId: 'b1', text: 'hello world', start: 6, end: 11 })
    expect(result).toEqual({
      ok: true,
      anchor: { blockId: 'b1', startOffset: 6, endOffset: 11, quote: 'world' },
    })
  })

  it('counts Arabic and emoji as single code points', () => {
    const text = 'مقدمة 🙂'
    expect(codePointLength(text)).toBe(7)
    const result = createAnchor({ blockId: 'b1', text, start: 0, end: 5 })
    expect(result.ok && result.anchor.quote).toBe('مقدمة')
  })

  it('caps the stored quote at 200 characters', () => {
    const long = 'x'.repeat(400)
    const result = createAnchor({ blockId: 'b1', text: long, start: 0, end: 400 })
    expect(result.ok && codePointLength(result.anchor.quote)).toBe(MAX_QUOTE_CHARS)
  })

  it('refuses an empty or backwards range', () => {
    expect(createAnchor({ blockId: 'b1', text: 'abc', start: 2, end: 2 })).toEqual({
      ok: false,
      key: 'comments.anchor.empty',
    })
    expect(createAnchor({ blockId: 'b1', text: 'abc', start: 3, end: 1 })).toEqual({
      ok: false,
      key: 'comments.anchor.empty',
    })
  })

  it('knows which offsets it covers', () => {
    const anchor = { blockId: 'b1', startOffset: 2, endOffset: 6, quote: 'text' }
    expect(anchorCovers(anchor, 2)).toBe(true)
    expect(anchorCovers(anchor, 5)).toBe(true)
    expect(anchorCovers(anchor, 6)).toBe(false)
  })

  it('detects overlapping ranges in the same block only', () => {
    const a = { blockId: 'b1', startOffset: 0, endOffset: 5, quote: 'abcde' }
    const b = { blockId: 'b1', startOffset: 3, endOffset: 8, quote: 'defgh' }
    const c = { blockId: 'b2', startOffset: 3, endOffset: 8, quote: 'defgh' }
    expect(anchorsOverlap(a, b)).toBe(true)
    expect(anchorsOverlap(a, c)).toBe(false)
  })
})

describe('thread layering', () => {
  it('paints oldest first so the newest overlapping thread is on top', () => {
    const older = thread({ id: 'old', createdAt: 100 })
    const newer = thread({ id: 'new', createdAt: 200 })
    expect(layerThreads([newer, older]).map((t) => t.id)).toEqual(['old', 'new'])
  })

  it('gives a thread a stable marker colour', () => {
    expect(markerColor('t1')).toBe(markerColor('t1'))
    expect(markerColor('t1')).toBeGreaterThanOrEqual(0)
    expect(markerColor('t1')).toBeLessThan(8)
  })
})

describe('comment limits', () => {
  it('refuses the 201st comment with the limit stated', () => {
    const full = thread({
      comments: Array.from({ length: MAX_THREAD_COMMENTS }, (_, i) => comment(`c${i}`)),
    })
    expect(canAddComment(full)).toEqual({
      allowed: false,
      key: 'comments.thread.limit',
      params: { limit: MAX_THREAD_COMMENTS },
    })
  })

  it('allows a comment below the limit', () => {
    expect(canAddComment(thread())).toEqual({ allowed: true })
  })

  it('refuses an empty body and a body over 4000 characters', () => {
    expect(validateCommentBody('   ')).toEqual({
      ok: false,
      key: 'comments.body.empty',
      params: { limit: MAX_COMMENT_CHARS },
    })
    expect(validateCommentBody('x'.repeat(MAX_COMMENT_CHARS + 1))).toEqual({
      ok: false,
      key: 'comments.body.limit',
      params: { limit: MAX_COMMENT_CHARS },
    })
    expect(validateCommentBody('  hello  ')).toEqual({ ok: true, body: 'hello' })
  })
})

describe('editing and deleting', () => {
  it('lets only the author edit, and records the edit time', () => {
    const result = editComment({ comment: comment('c1'), actorId: 'u2', body: 'x', at: 50 })
    expect(result).toEqual({ error: 'not-author' })
    const edited = editComment({ comment: comment('c1'), actorId: 'u1', body: 'fixed', at: 50 })
    if ('error' in edited) throw new Error('expected an edit')
    expect(edited.comment.body).toBe('fixed')
    expect(edited.view.edited).toBe(true)
    expect(edited.view.editedAt).toBe(50)
    expect(edited.view.createdAt).toBe(1000)
  })

  it('lets an editor with manage rights delete any comment', () => {
    expect(canDeleteComment(comment('c1'), { id: 'u9', canManage: true })).toBe(true)
    expect(canDeleteComment(comment('c1'), { id: 'u9', canManage: false })).toBe(false)
    expect(canEditComment(comment('c1'), 'u9')).toBe(false)
  })

  it('leaves a stub so the thread keeps its shape', () => {
    const two = thread({ comments: [comment('c1'), comment('c2')] })
    const result = deleteComment({
      thread: two,
      commentId: 'c1',
      actor: { id: 'u1', canManage: false },
      at: 60,
    })
    expect(result.thread!.comments).toHaveLength(2)
    expect(commentView(result.thread!.comments[0]!).stubKey).toBe('comments.deleted-stub')
  })

  it('removes the thread when the only comment is deleted', () => {
    const result = deleteComment({
      thread: thread(),
      commentId: 'c1',
      actor: { id: 'u1', canManage: false },
      at: 60,
    })
    expect(result.thread).toBeNull()
  })

  it('does nothing for a comment the actor may not delete', () => {
    const original = thread({ comments: [comment('c1'), comment('c2')] })
    const result = deleteComment({
      thread: original,
      commentId: 'c1',
      actor: { id: 'u9', canManage: false },
      at: 60,
    })
    expect(result.thread).toBe(original)
  })
})

describe('opening a thread', () => {
  it('scrolls the anchor into view and focuses the reply field', () => {
    expect(openThread(thread())).toEqual({
      scrollTo: { blockId: 'b1', startOffset: 2, endOffset: 6 },
      focus: 'reply-field',
    })
  })

  it('focuses the reply field for a page level thread with no anchor', () => {
    expect(openThread(thread({ anchor: null }))).toEqual({ scrollTo: null, focus: 'reply-field' })
  })
})
