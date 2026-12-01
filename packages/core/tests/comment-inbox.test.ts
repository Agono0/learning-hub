/** The comment inbox rules (spec 09 COL-029). */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_INBOX_FILTER,
  INBOX_COUNT_CAP,
  INBOX_FILTERS,
  INBOX_PAGE_SIZE,
  INBOX_PREVIEW_CHARS,
  inboxCountBadge,
  inboxCounts,
  inboxMembership,
  inboxPage,
  inboxPreview,
  inboxUnread,
  inboxUnreadTotal,
  sortInbox,
  type InboxEntry,
  type InboxThreadFacts,
} from '../src/comments/inbox'

const facts = (over: Partial<InboxThreadFacts> = {}): InboxThreadFacts => ({
  threadId: 't1',
  pageId: 'p1',
  createdBy: 'someone',
  resolvedAt: null,
  commenters: ['someone'],
  mentionedUserIds: [],
  lastActivityAt: 100,
  lastCommentAuthorId: 'someone',
  ...over,
})

const entry = (over: Partial<InboxEntry> & { facts: InboxThreadFacts }): InboxEntry => ({
  pageTitle: 'Page',
  preview: '',
  commentCount: 1,
  readAt: null,
  memberships: [],
  unread: false,
  ...over,
})

describe('inbox filters', () => {
  it('covers the six spec filters and opens on all', () => {
    expect(INBOX_FILTERS).toEqual(['mentions', 'mine', 'replies', 'assigned', 'resolved', 'all'])
    expect(DEFAULT_INBOX_FILTER).toBe('all')
  })

  it('files a mention under mentions and all', () => {
    const f = facts({ mentionedUserIds: ['me'] })
    expect(inboxMembership(f, 'me', [])).toEqual(['mentions', 'all'])
  })

  it('files a thread I started under mine and all', () => {
    const f = facts({ createdBy: 'me', commenters: ['me'] })
    expect(inboxMembership(f, 'me', [])).toEqual(['mine', 'all'])
  })

  it('files a thread with someone else’s reply under replies, mine and all', () => {
    const f = facts({ createdBy: 'me', commenters: ['me', 'someone'] })
    expect(inboxMembership(f, 'me', [])).toEqual(['mine', 'replies', 'all'])
  })

  it('files a resolved thread I take part in under resolved too', () => {
    const f = facts({ createdBy: 'me', commenters: ['me'], resolvedAt: 90 })
    expect(inboxMembership(f, 'me', [])).toEqual(['mine', 'resolved', 'all'])
  })

  it('never files anything under assigned before COL-036', () => {
    const f = facts({ createdBy: 'me', mentionedUserIds: ['me'], commenters: ['me', 'x'] })
    expect(inboxMembership(f, 'me', ['p1'])).not.toContain('assigned')
  })

  it('adds a watched page’s threads under all without a mention', () => {
    const f = facts({})
    expect(inboxMembership(f, 'me', ['p1'])).toEqual(['all'])
    expect(inboxMembership(f, 'me', [])).toEqual([])
  })

  it('a stranger’s reply in a thread I only watch is not a reply to me', () => {
    const f = facts({ commenters: ['a', 'b'] })
    expect(inboxMembership(f, 'me', ['p1'])).toEqual(['all'])
  })
})

describe('unread', () => {
  const someoneElseActive = facts({ lastActivityAt: 200, lastCommentAuthorId: 'someone' })

  it('is unread when someone else’s comment is newer than my mark', () => {
    expect(inboxUnread(someoneElseActive, 'me', 100)).toBe(true)
    expect(inboxUnread(someoneElseActive, 'me', null)).toBe(true)
  })

  it('is read once my mark passes the newest activity', () => {
    expect(inboxUnread(someoneElseActive, 'me', 200)).toBe(false)
  })

  it('is read when the newest comment is my own or there are none', () => {
    expect(inboxUnread(facts({ lastCommentAuthorId: 'me' }), 'me', null)).toBe(false)
    expect(inboxUnread(facts({ lastCommentAuthorId: null }), 'me', null)).toBe(false)
  })
})

describe('preview, order, pages and counts', () => {
  it('caps the preview at 140 code points with an ellipsis, counting Arabic once', () => {
    const long = 'مرحبا '.repeat(60)
    const preview = inboxPreview(long)
    expect([...preview]).toHaveLength(INBOX_PREVIEW_CHARS)
    expect(preview.endsWith('…')).toBe(true)
    expect(inboxPreview('  short\nline  ')).toBe('short line')
  })

  it('sorts newest activity first with a stable tie break', () => {
    const a = entry({ facts: facts({ threadId: 'b', lastActivityAt: 5 }) })
    const b = entry({ facts: facts({ threadId: 'a', lastActivityAt: 5 }) })
    const c = entry({ facts: facts({ threadId: 'c', lastActivityAt: 9 }) })
    expect(sortInbox([a, b, c]).map((e) => e.facts.threadId)).toEqual(['c', 'a', 'b'])
  })

  it('pages at 50 and reports the next offset, never the whole list at once', () => {
    const entries = Array.from({ length: 120 }, (_, i) =>
      entry({ facts: facts({ threadId: `t${i}`, lastActivityAt: i }) }),
    )
    const first = inboxPage(entries)
    expect(first.items).toHaveLength(INBOX_PAGE_SIZE)
    expect(first.hasMore).toBe(true)
    const third = inboxPage(entries, 100)
    expect(third.items).toHaveLength(20)
    expect(third.hasMore).toBe(false)
  })

  it('counts per filter over the same entries and caps the badge at 99+', () => {
    const entries = [
      entry({
        facts: facts({ threadId: 't1', mentionedUserIds: ['me'] }),
        memberships: ['mentions', 'all'],
      }),
      entry({ facts: facts({ threadId: 't2', createdBy: 'me' }), memberships: ['mine', 'all'] }),
    ]
    expect(inboxCounts(entries)).toEqual({
      mentions: 1,
      mine: 1,
      replies: 0,
      assigned: 0,
      resolved: 0,
      all: 2,
    })
    expect(inboxCountBadge(INBOX_COUNT_CAP + 12)).toBe('99+')
    expect(inboxCountBadge(3)).toBe('3')
  })

  it('totals the unread entries for the bell badge', () => {
    const entries = [
      entry({ facts: facts({ threadId: 't1' }), unread: true }),
      entry({ facts: facts({ threadId: 't2' }), unread: false }),
      entry({ facts: facts({ threadId: 't3' }), unread: true }),
    ]
    expect(inboxUnreadTotal(entries)).toBe(2)
  })
})
