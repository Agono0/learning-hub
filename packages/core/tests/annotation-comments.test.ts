import { describe, expect, it } from 'vitest'
import {
  REPLY_MAX,
  addReply,
  canDelete,
  deleteReply,
  editReply,
  threadsAvailable,
  visibleReplies,
  type Reply,
} from '../src/reading/comments'

const base = {
  annotationId: 'ann-1',
  authorId: 'author-a',
  authorName: 'A',
  createdAt: '2026-12-01T10:00:00.000Z',
  shared: true,
}

function withReply(text: string, id = 'r1', createdAt = base.createdAt): Reply[] {
  const result = addReply([], { ...base, id, text, createdAt })
  if (!result.ok) throw new Error(result.reason)
  return result.replies
}

describe('comment threads (ARV-005)', () => {
  it('a private document has no threads', () => {
    expect(threadsAvailable(false)).toBe(false)
    expect(addReply([], { ...base, id: 'r1', text: 'hi', shared: false })).toEqual({
      ok: false,
      reason: 'private',
    })
  })

  it('a reply is plain text, trimmed, and capped at two thousand characters', () => {
    const replies = withReply('  a reply  ')
    expect(replies[0]?.text).toBe('a reply')
    expect(addReply([], { ...base, id: 'r2', text: '   ' })).toEqual({ ok: false, reason: 'empty' })
    expect(addReply([], { ...base, id: 'r3', text: 'x'.repeat(REPLY_MAX + 1) })).toEqual({
      ok: false,
      reason: 'too-long',
    })
  })

  it('an edit is marked edited and an empty edit changes nothing', () => {
    const replies = withReply('first')
    const edited = editReply(replies, 'r1', 'second', '2026-12-01T11:00:00.000Z')
    expect(edited[0]).toMatchObject({ text: 'second', editedAt: '2026-12-01T11:00:00.000Z' })
    expect(editReply(replies, 'r1', '  ', '2026-12-01T11:00:00.000Z')[0]?.text).toBe('first')
  })

  it('only the author and the document owner can delete', () => {
    const replies = withReply('mine')
    expect(canDelete(replies[0]!, 'author-a', 'owner')).toBe(true)
    expect(canDelete(replies[0]!, 'owner', 'owner')).toBe(true)
    expect(canDelete(replies[0]!, 'someone-else', 'owner')).toBe(false)
    expect(
      deleteReply(replies, 'r1', { actorId: 'someone-else', documentOwnerId: 'owner', at: 'now' }),
    ).toEqual({ ok: false, reason: 'not-allowed' })
  })

  it('a deleted reply leaves a placeholder when others answered after it, and simply goes otherwise', () => {
    const replies = withReply('first', 'r1', '2026-12-01T10:00:00.000Z')
    const second = addReply(replies, {
      ...base,
      id: 'r2',
      text: 'second',
      authorId: 'author-b',
      createdAt: '2026-12-01T11:00:00.000Z',
    })
    if (!second.ok) throw new Error(second.reason)
    const kept = deleteReply(second.replies, 'r1', {
      actorId: 'author-a',
      documentOwnerId: 'owner',
      at: '2026-12-02T00:00:00.000Z',
    })
    expect(kept.ok).toBe(true)
    if (!kept.ok) return
    expect(kept.placeholder).toBe(true)
    expect(kept.replies).toHaveLength(2)
    expect(kept.replies[0]).toMatchObject({ deletedAt: '2026-12-02T00:00:00.000Z', text: '' })

    const last = deleteReply(second.replies, 'r2', {
      actorId: 'author-b',
      documentOwnerId: 'owner',
      at: '2026-12-02T00:00:00.000Z',
    })
    if (!last.ok) return
    expect(last.placeholder).toBe(false)
    expect(last.replies).toHaveLength(1)
  })

  it('a revoked person stops being shown from that moment, and what they wrote before stays', () => {
    const early = withReply('early', 'r1', '2026-12-01T09:00:00.000Z')
    const later = addReply(early, {
      ...base,
      id: 'r2',
      text: 'later',
      createdAt: '2026-12-03T09:00:00.000Z',
    })
    if (!later.ok) throw new Error(later.reason)
    const shown = visibleReplies(later.replies, [
      { authorId: 'author-a', since: '2026-12-02T00:00:00.000Z' },
    ])
    expect(shown.map((r) => r.id)).toEqual(['r1'])
  })
})
