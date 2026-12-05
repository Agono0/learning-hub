import { describe, expect, it } from 'vitest'
import {
  DISCUSSION_PAGE_SIZE,
  addDiscussionComment,
  canPostToDiscussion,
  countBadge,
  discussionAccess,
  discussionExport,
  discussionPage,
  discussionRecipients,
  isDiscussionMuted,
  orderDiscussion,
  replyParent,
  setDiscussionMuted,
  type DiscussionComment,
} from '../src/comments/discussion'

function comment(
  id: string,
  createdAt: number,
  overrides: Partial<DiscussionComment> = {},
): DiscussionComment {
  return {
    id,
    threadId: 'p1',
    body: id,
    authorId: 'u1',
    createdAt,
    editedAt: null,
    deletedAt: null,
    replyToId: null,
    ...overrides,
  }
}

describe('footer order', () => {
  it('lists oldest first with each reply under the comment it answers', () => {
    const comments = [
      comment('c2', 2),
      comment('c1', 1),
      comment('r1', 3, { replyToId: 'c1' }),
      comment('r2', 4, { replyToId: 'c2' }),
    ]
    expect(orderDiscussion(comments).map((c) => c.id)).toEqual(['c1', 'r1', 'c2', 'r2'])
  })

  it('shows a reply whose parent is gone as a top level comment', () => {
    const comments = [comment('r1', 1, { replyToId: 'gone' })]
    expect(orderDiscussion(comments).map((c) => c.id)).toEqual(['r1'])
  })

  it('keeps a reply to a reply on the same top level comment', () => {
    const comments = [comment('c1', 1), comment('r1', 2, { replyToId: 'c1' })]
    expect(replyParent(comments, 'r1')).toBe('c1')
    expect(replyParent(comments, 'c1')).toBe('c1')
    expect(replyParent(comments, 'nope')).toBeNull()
  })
})

describe('adding a comment', () => {
  it('attaches a reply to a reply to the top level comment', () => {
    const comments = [comment('c1', 1), comment('r1', 2, { replyToId: 'c1' })]
    const result = addDiscussionComment({
      comments,
      pageId: 'p1',
      id: 'r2',
      authorId: 'u2',
      body: 'agree',
      at: 3,
      replyToId: 'r1',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.comments.at(-1)?.replyToId).toBe('c1')
  })

  it('refuses an empty body and a body over the limit', () => {
    const empty = addDiscussionComment({
      comments: [],
      pageId: 'p1',
      id: 'c1',
      authorId: 'u1',
      body: '   ',
      at: 1,
    })
    expect(empty).toEqual({ ok: false, key: 'comments.body.empty' })
    const long = addDiscussionComment({
      comments: [],
      pageId: 'p1',
      id: 'c1',
      authorId: 'u1',
      body: 'x'.repeat(4001),
      at: 1,
    })
    expect(long).toEqual({ ok: false, key: 'comments.body.limit' })
  })

  it('refuses a reply to a comment that is not there', () => {
    const result = addDiscussionComment({
      comments: [],
      pageId: 'p1',
      id: 'c1',
      authorId: 'u1',
      body: 'hi',
      at: 1,
      replyToId: 'gone',
    })
    expect(result).toEqual({ ok: false, key: 'comments.reply.missing' })
  })
})

describe('pagination', () => {
  const many = Array.from({ length: 25 }, (_, index) => comment(`c${index}`, index))

  it('loads 20 comments and offers more', () => {
    const page = discussionPage(many)
    expect(page.items).toHaveLength(DISCUSSION_PAGE_SIZE)
    expect(page.hasMore).toBe(true)
    expect(page.nextOffset).toBe(20)
  })

  it('loads 20 more from the next offset and stops at the end', () => {
    const page = discussionPage(many, 20)
    expect(page.items).toHaveLength(5)
    expect(page.hasMore).toBe(false)
    expect(page.nextOffset).toBe(25)
  })
})

describe('count badge', () => {
  it('shows the count up to 99 and caps the display at 99+', () => {
    expect(countBadge(0)).toEqual({ text: '0', capped: false, total: 0 })
    expect(countBadge(99)).toEqual({ text: '99', capped: false, total: 99 })
    expect(countBadge(100)).toEqual({ text: '99+', capped: true, total: 100 })
  })
})

describe('who sees the discussion', () => {
  it('never shows it to a public reader', () => {
    expect(discussionAccess({ capabilities: ['content.comment'], isPublicReader: true })).toEqual({
      visible: false,
      reason: 'public-reader',
    })
  })

  it('needs the comment capability', () => {
    expect(discussionAccess({ capabilities: ['content.read'], isPublicReader: false })).toEqual({
      visible: false,
      reason: 'no-comment-rights',
    })
    expect(discussionAccess({ capabilities: ['content.comment'], isPublicReader: false })).toEqual({
      visible: true,
      reason: null,
    })
  })

  it('blocks new comments only under a full lock', () => {
    const capabilities = ['content.comment']
    expect(canPostToDiscussion({ capabilities, lock: 'none' })).toBe(true)
    expect(canPostToDiscussion({ capabilities, lock: 'partial' })).toBe(true)
    expect(canPostToDiscussion({ capabilities, lock: 'full' })).toBe(false)
    expect(canPostToDiscussion({ capabilities: ['content.read'], lock: 'none' })).toBe(false)
  })
})

describe('who hears about a comment', () => {
  it('notifies the owner and the people already in the page once each, never the author', () => {
    const result = discussionRecipients({
      comment: comment('c1', 1, { authorId: 'u1' }),
      pageOwnerId: 'owner',
      participantIds: ['u1', 'u2', 'owner'],
      mentionedIds: [],
      muted: false,
    })
    expect(result).toEqual([
      { recipientId: 'owner', reason: 'comment' },
      { recipientId: 'u2', reason: 'comment' },
    ])
  })

  it('calls a reply a reply and a mention a mention', () => {
    const result = discussionRecipients({
      comment: comment('r1', 1, { authorId: 'u1', replyToId: 'c1' }),
      pageOwnerId: 'owner',
      participantIds: ['u2'],
      mentionedIds: ['u3'],
      muted: false,
    })
    expect(result).toEqual([
      { recipientId: 'owner', reason: 'reply' },
      { recipientId: 'u2', reason: 'reply' },
      { recipientId: 'u3', reason: 'mention' },
    ])
  })

  it('keeps only direct mentions on a muted page', () => {
    const result = discussionRecipients({
      comment: comment('c1', 1, { authorId: 'u1' }),
      pageOwnerId: 'owner',
      participantIds: ['u2'],
      mentionedIds: ['u3'],
      muted: true,
    })
    expect(result).toEqual([{ recipientId: 'u3', reason: 'mention' }])
  })
})

describe('mute and export', () => {
  it('mutes one page without touching the others', () => {
    const prefs = setDiscussionMuted({ mutedPageIds: [] }, 'p1', true)
    expect(isDiscussionMuted(prefs, 'p1')).toBe(true)
    expect(isDiscussionMuted(prefs, 'p2')).toBe(false)
    const unmuted = setDiscussionMuted(prefs, 'p1', false)
    expect(unmuted.mutedPageIds).toEqual([])
  })

  it('includes comments in an export only when the dialog option is on', () => {
    const comments = [comment('c1', 1)]
    expect(discussionExport(comments, false).comments).toEqual([])
    expect(discussionExport(comments, true).comments).toHaveLength(1)
  })
})
