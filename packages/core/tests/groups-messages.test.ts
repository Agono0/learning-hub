import { describe, expect, it } from 'vitest'
import { filterContentSafety } from '../src/online/index'
import {
  DEFAULT_NOTIFY_MODE,
  EDIT_WINDOW_MS,
  MESSAGE_MAX_CHARS,
  canDeleteOwn,
  displayUnread,
  markRead,
  planDeliveries,
  replyCount,
  resolveMentions,
  threadInOrder,
  threadParentFor,
  unreadCount,
  validateEdit,
  validateMessage,
  type GroupMemberRef,
  type ThreadMessage,
} from '../src/groups/messages'

const members: GroupMemberRef[] = [
  { userId: 'a', handle: 'ann' },
  { userId: 'b', handle: 'Bo' },
  { userId: 'c', handle: 'cy', left: true },
  { userId: 'me', handle: 'me' },
]

describe('mentions', () => {
  it('resolves two members once each and leaves non members as plain text', () => {
    const r = resolveMentions('hi @ann @bo and @ann again, @nobody', members, 'me')
    expect(r.userIds).toEqual(['a', 'b'])
    expect(r.plain).toEqual(['nobody'])
  })
  it('does not notify the author, a leaver, or individuals for the group handle', () => {
    const r = resolveMentions('@me @cy @group', members, 'me')
    expect(r.userIds).toEqual([])
    expect(r.groupWide).toBe(true)
    expect(r.plain).toEqual(['cy'])
  })
  it('ignores an email address', () => {
    expect(resolveMentions('mail ann@ann.com', members, 'me').userIds).toEqual([])
  })
})

describe('deliveries', () => {
  it('sends two notifications for two mentioned members, not four', () => {
    const d = planDeliveries(['a', 'b'], {}, ['a', 'b', 'me'], 'me')
    expect(d).toHaveLength(2)
    expect(d.every((x) => x.push && x.inApp)).toBe(true)
  })
  it('mutes push but keeps in-app entries for a mention', () => {
    const d = planDeliveries(['a'], { a: 'muted' }, ['a'], 'me')
    expect(d).toEqual([{ userId: 'a', push: false, inApp: true }])
    expect(planDeliveries([], { a: 'muted' }, ['a'], 'me')).toEqual([])
  })
  it('defaults to mentions only and notifies everyone in all mode', () => {
    expect(DEFAULT_NOTIFY_MODE).toBe('mentions')
    expect(planDeliveries([], {}, ['a'], 'me')).toEqual([])
    expect(planDeliveries([], { a: 'all' }, ['a'], 'me')).toHaveLength(1)
  })
})

describe('message limit', () => {
  it('counts mention characters and refuses over 500', () => {
    expect(validateMessage('x'.repeat(MESSAGE_MAX_CHARS), filterContentSafety)).toBeNull()
    expect(validateMessage('x'.repeat(MESSAGE_MAX_CHARS + 1), filterContentSafety)).toMatchObject({
      code: 'too_long',
    })
    expect(validateMessage('@'.concat('a'.repeat(499)), filterContentSafety)).toBeNull()
    expect(validateMessage('   ', filterContentSafety)).toEqual({ code: 'empty' })
  })
})

describe('threads and unread', () => {
  const msgs: ThreadMessage[] = [
    { id: 'p', parentId: null, createdAt: 1 },
    { id: 'r1', parentId: 'p', createdAt: 3 },
    { id: 'r2', parentId: 'p', createdAt: 2 },
  ]
  it('attaches a reply to a reply to the original parent', () => {
    expect(threadParentFor('r1', msgs)).toEqual({ parentId: 'p' })
    expect(threadParentFor('p', msgs)).toEqual({ parentId: 'p' })
    expect(threadParentFor('zz', msgs)).toEqual({ error: 'not_found' })
  })
  it('counts replies from rows and orders by time', () => {
    expect(replyCount('p', msgs)).toBe(2)
    expect(threadInOrder('p', msgs).map((m) => m.id)).toEqual(['p', 'r2', 'r1'])
  })
  it('counts three messages after a read exactly, and caps the display', () => {
    const times = [1, 2, 3, 4, 5]
    const pos = markRead(times.slice(0, 2), 0)
    expect(unreadCount(times, pos)).toBe(3)
    expect(displayUnread(99)).toBe('99')
    expect(displayUnread(100)).toBe('99+')
    expect(markRead([], 7)).toBe(7)
  })
})

describe('edit window', () => {
  const m = { createdAt: 0 }
  it('allows an edit inside 15 minutes and refuses after with the window', () => {
    expect(validateEdit(m, 'new text', EDIT_WINDOW_MS, filterContentSafety)).toBeNull()
    expect(validateEdit(m, 'new text', EDIT_WINDOW_MS + 1, filterContentSafety)).toEqual({
      code: 'window_passed',
      windowMs: EDIT_WINDOW_MS,
    })
    expect(canDeleteOwn(m, EDIT_WINDOW_MS + 1)).toBe(false)
  })
  it('refuses an edit of a deleted message and re-checks the text', () => {
    expect(validateEdit({ createdAt: 0, deleted: true }, 'x', 1, filterContentSafety)).toEqual({
      code: 'deleted',
    })
    expect(validateEdit(m, '', 1, filterContentSafety)).toEqual({ code: 'empty' })
    expect(validateEdit(m, 'ok', 1, () => ({ isClean: false }))).toEqual({ code: 'unsafe' })
  })
})
