import { describe, expect, it } from 'vitest'
import {
  HOURLY_LIMITS,
  MAX_LINKS_PER_BODY,
  checkLinks,
  checkRateLimit,
  fileReport,
  findDuplicate,
  isBlockedBetween,
  moderationQueue,
  renderForViewer,
  reportedPersonView,
  resolveReport,
  visibleAfterUnblock,
  type Report,
} from '../src/groups/moderation'

const rep = (over: Partial<Report> = {}): Report => ({
  id: 'r',
  reporterId: 'a',
  itemKey: 'm1',
  reason: 'spam',
  snapshot: 'text',
  createdAt: 0,
  resolution: null,
  resolutionNote: null,
  ...over,
})

describe('reports', () => {
  it('stores the text at report time and allows one report per item per reporter', () => {
    const r = fileReport(
      { id: 'r1', reporterId: 'a', itemKey: 'm1', reason: 'hate', currentText: 'old' },
      [],
      5,
    )
    expect(r.ok && r.report.snapshot).toBe('old')
    if (!r.ok) return
    expect(
      fileReport(
        { id: 'r2', reporterId: 'a', itemKey: 'm1', reason: 'spam', currentText: 'new' },
        [r.report],
        6,
      ),
    ).toEqual({ ok: false, error: { code: 'already_reported', existingId: 'r1' } })
    expect(
      fileReport(
        { id: 'r3', reporterId: 'a', itemKey: 'm1', reason: 'nope', currentText: 'x' },
        [],
        1,
      ),
    ).toEqual({ ok: false, error: { code: 'bad_reason' } })
  })
  it('puts minor safety ahead of spam and orders by age inside a reason', () => {
    const q = moderationQueue([
      rep({ id: 'spam-old', reason: 'spam', createdAt: 1 }),
      rep({ id: 'minor-new', reason: 'minor_safety', createdAt: 99 }),
      rep({ id: 'spam-new', reason: 'spam', createdAt: 50 }),
      rep({ id: 'done', reason: 'hate', resolution: 'no_action' }),
    ])
    expect(q.map((r) => r.id)).toEqual(['minor-new', 'spam-old', 'spam-new'])
  })
  it('needs a reason for actioned and calls deleted content unactionable', () => {
    expect(resolveReport(rep(), 'actioned', ' ', true)).toEqual({
      ok: false,
      error: { code: 'reason_required' },
    })
    const ok = resolveReport(rep(), 'actioned', 'removed', true)
    expect(ok.ok && ok.report.resolution).toBe('actioned')
    const gone = resolveReport(rep(), 'actioned', '', false)
    expect(gone.ok && gone.report.resolution).toBe('unactionable')
    if (ok.ok)
      expect(resolveReport(ok.report, 'no_action', '', true)).toEqual({
        ok: false,
        error: { code: 'already_resolved' },
      })
  })
  it('never exposes the reporter to the reported person', () => {
    expect(Object.keys(reportedPersonView(rep())).sort()).toEqual(['reason', 'resolution'])
  })
})

describe('blocks', () => {
  const blocks = [{ blocker: 'a', blocked: 'b', since: 100 }]
  const msg = { authorId: 'b', sentAt: 150 }
  it('is mutual in effect', () => {
    expect(isBlockedBetween('a', 'b', blocks)).toBe(true)
    expect(isBlockedBetween('b', 'a', blocks)).toBe(true)
    expect(isBlockedBetween('a', 'c', blocks)).toBe(false)
  })
  it('shows a placeholder in group chat and hides elsewhere', () => {
    expect(renderForViewer(msg, 'a', blocks, [], 'group_chat')).toEqual({ kind: 'placeholder' })
    expect(renderForViewer(msg, 'a', blocks, [], 'discovery')).toEqual({ kind: 'hidden' })
    expect(renderForViewer({ authorId: 'b', sentAt: 1 }, 'b', blocks, [], 'group_chat').kind).toBe(
      'content',
    )
  })
  it('hides a muted person for the muter only', () => {
    expect(renderForViewer({ authorId: 'm', sentAt: 1 }, 'a', [], ['m'], 'group_chat')).toEqual({
      kind: 'hidden',
    })
    expect(renderForViewer({ authorId: 'a', sentAt: 1 }, 'm', [], ['m'], 'group_chat').kind).toBe(
      'content',
    )
  })
  it('does not restore messages sent during the block', () => {
    expect(visibleAfterUnblock({ sentAt: 50 }, 100, 200)).toBe(true)
    expect(visibleAfterUnblock({ sentAt: 150 }, 100, 200)).toBe(false)
    expect(visibleAfterUnblock({ sentAt: 250 }, 100, 200)).toBe(true)
    expect(visibleAfterUnblock({ sentAt: 150 }, 100, null)).toBe(false)
  })
})

describe('rate limits and spam', () => {
  const DAY = 86_400_000
  it('refuses the 11th report in an hour, names the limit and the reset', () => {
    const recent = Array.from({ length: HOURLY_LIMITS.report }, (_, i) => i * 1000)
    const d = checkRateLimit('report', recent, 60_000, { createdAt: 0 - 10 * DAY })
    expect(d).toMatchObject({ allowed: false, limit: 10, resetsAt: 3_600_000 })
    expect(d.message).toContain('10 times per hour')
  })
  it('halves the limit for an account under 24 hours old', () => {
    const recent = Array.from({ length: 5 }, (_, i) => i)
    expect(checkRateLimit('report', recent, 100, { createdAt: 0 }).allowed).toBe(false)
    expect(checkRateLimit('report', recent, 100, { createdAt: -2 * DAY }).allowed).toBe(true)
  })
  it('lets a lifted account through and forgets actions older than an hour', () => {
    const recent = Array.from({ length: 10 }, () => 0)
    expect(
      checkRateLimit('report', recent, 100, { createdAt: -9 * DAY, liftedUntil: 1000 }).allowed,
    ).toBe(true)
    expect(checkRateLimit('report', recent, 3_600_001, { createdAt: -9 * DAY }).allowed).toBe(true)
  })
  it('counts links and refuses more than three', () => {
    expect(checkLinks('a https://x.com b http://y.org')).toEqual({ ok: true })
    const four = 'https://a.co https://b.co https://c.co https://d.co'
    expect(checkLinks(four)).toEqual({ ok: false, count: 4, max: MAX_LINKS_PER_BODY })
  })
  it('finds repeated text across items with a pointer to the first', () => {
    const earlier = [{ id: 'q1', text: 'Buy   NOW' }]
    expect(findDuplicate('buy now ', earlier)).toEqual({ id: 'q1' })
    expect(findDuplicate('different', earlier)).toBeNull()
  })
})
