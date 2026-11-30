/** Mentions, one level threads and the honest unread count (SOC-1701, SOC-1702, SOC-1704). */
import { describe, expect, it } from 'vitest'
import {
  countsAsUnread,
  extractMentions,
  notificationsFor,
  resolveMentions,
  withinMessageLimit,
} from '../src/groups/mentions'
import {
  attachTo,
  parentView,
  quoteLine,
  replyCount,
  threadOrder,
  type ThreadMessage,
} from '../src/groups/threads'
import {
  aggregateForOwner,
  displayCount,
  markRead,
  needsRecompute,
  unreadCount,
} from '../src/groups/unread'

const members = ['ann', 'sam', 'kim']

describe('mentions', () => {
  it('resolves only to current members and leaves the rest plain', () => {
    const res = resolveMentions({ body: '@sam and @ghost look', author: 'ann', members })
    expect(res.notify).toEqual(['sam'])
    expect(res.plain).toEqual(['ghost'])
  })

  it('notifies once per person per message, not once per mention', () => {
    const res = resolveMentions({
      body: '@sam @sam @kim',
      author: 'ann',
      members,
    })
    expect(notificationsFor(res, false)).toBe(2)
  })

  it('never notifies the author for mentioning themselves', () => {
    const res = resolveMentions({ body: '@ann hello', author: 'ann', members })
    expect(res.notify).toEqual([])
    expect(res.plain).toEqual(['ann'])
  })

  it('treats a group handle as a group wide note with no individual notification', () => {
    const res = resolveMentions({
      body: '@club tonight',
      author: 'ann',
      members,
      groupHandle: 'club',
    })
    expect(res.groupWide).toBe(true)
    expect(notificationsFor(res, false)).toBe(0)
  })

  it('sends nothing from a muted group and still counts the message as unread', () => {
    const res = resolveMentions({ body: '@sam hi', author: 'ann', members })
    expect(notificationsFor(res, true)).toBe(0)
    expect(countsAsUnread()).toBe(true)
  })

  it('counts the mention as characters against the limit', () => {
    expect(extractMentions('@sam @kim hi')).toEqual(['sam', 'kim'])
    expect(withinMessageLimit('@sam ' + 'x'.repeat(494))).toBe(true)
    expect(withinMessageLimit('@sam ' + 'x'.repeat(496))).toBe(false)
  })
})

describe('threads', () => {
  const parent: ThreadMessage = {
    id: 'm1',
    parentId: null,
    body: 'line one\nline two',
    createdAt: 1,
  }
  const first: ThreadMessage = { id: 'm2', parentId: 'm1', body: 'a', createdAt: 2 }
  const nested: ThreadMessage = { id: 'm3', parentId: 'm2', body: 'b', createdAt: 3 }

  it('attaches a reply to a reply to the same parent, so the depth stays one', () => {
    const byId = new Map([parent, first, nested].map((m) => [m.id, m]))
    expect(attachTo(byId, 'm2')).toBe('m1')
    expect(attachTo(byId, 'm1')).toBe('m1')
  })

  it('quotes the first line and orders replies by time', () => {
    expect(quoteLine(parent.body)).toBe('line one')
    const ordered = threadOrder(parent, [nested, first])
    expect(ordered.map((m) => m.id)).toEqual(['m1', 'm2', 'm3'])
  })

  it('recomputes the count from rows and marks a deleted parent without dropping replies', () => {
    expect(replyCount([first, nested])).toBe(2)
    expect(parentView({ ...parent, deleted: true })).toBe('deleted')
    expect(parentView(parent)).toBe('shown')
  })
})

describe('unread', () => {
  it('counts from the stored position, never negative', () => {
    expect(unreadCount(10, 7)).toBe(3)
    expect(unreadCount(3, 3)).toBe(0)
    expect(unreadCount(2, 5)).toBe(0)
  })

  it('caps the badge and keeps the exact number available', () => {
    expect(displayCount(99)).toBe('99')
    expect(displayCount(100)).toBe('99+')
    expect(displayCount(3)).toBe('3')
  })

  it('marks read at the newest message and flags an inconsistent position', () => {
    expect(markRead(12)).toBe(12)
    expect(needsRecompute(5, 9)).toBe(true)
    expect(needsRecompute(9, 5)).toBe(false)
  })

  it('never aggregates a count for an owner', () => {
    expect(aggregateForOwner()).toBeNull()
  })
})
