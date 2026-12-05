/**
 * The audit screen's state rules: query building, filter toggles, empty wording, day grouping,
 * value summaries and keyset paging (PRM-040 to PRM-046).
 */
import { describe, expect, it } from 'vitest'
import {
  AuditPager,
  EMPTY_AUDIT_FILTER,
  actionParts,
  auditApiHref,
  auditExportHref,
  auditQuery,
  countLabel,
  dayKey,
  defaultRange,
  emptyMessageKey,
  groupRowsByDay,
  hasFilters,
  toLocalInputValue,
  toggleValue,
  valueDelta,
  type AuditPage,
  type AuditRowView,
} from '@/lib/workspace-audit-controller'

const row = (over: Partial<AuditRowView> = {}): AuditRowView => ({
  id: 1,
  actor: 'm1',
  action: 'member.role.changed',
  target: 'm2',
  at: '2026-06-20T10:00:00.000Z',
  oldValue: { role: 'viewer' },
  newValue: { role: 'editor' },
  ...over,
})

const page = (over: Partial<AuditPage> = {}): AuditPage => ({
  rows: [],
  nextCursor: null,
  empty: null,
  clamped: false,
  truncated: false,
  canReadAll: true,
  range: { from: '2026-04-01T00:00:00.000Z', to: '2026-06-30T00:00:00.000Z' },
  ...over,
})

describe('filters', () => {
  it('knows when nothing is filtered', () => {
    expect(hasFilters(EMPTY_AUDIT_FILTER)).toBe(false)
    expect(hasFilters({ ...EMPTY_AUDIT_FILTER, target: '   ' })).toBe(false)
    expect(hasFilters({ ...EMPTY_AUDIT_FILTER, actions: ['invite.created'] })).toBe(true)
    expect(hasFilters({ ...EMPTY_AUDIT_FILTER, from: '2026-06-01T00:00' })).toBe(true)
  })

  it('toggles a value in and out of a multi-select', () => {
    expect(toggleValue([], 'admin')).toEqual(['admin'])
    expect(toggleValue(['admin', 'owner'], 'owner')).toEqual(['admin'])
    expect(toggleValue(['admin'], 'owner')).toEqual(['admin', 'owner'])
  })
})

describe('query building', () => {
  it('leaves empty values out', () => {
    expect(auditQuery({ workspaceId: 'w1', viewerMemberId: '', filter: EMPTY_AUDIT_FILTER })).toBe(
      'workspaceId=w1',
    )
  })

  it('joins several actors with commas and normalises dates to ISO', () => {
    const q = auditQuery({
      workspaceId: 'w1',
      viewerMemberId: 'm1',
      filter: { ...EMPTY_AUDIT_FILTER, actors: ['a', 'b'], from: '2026-06-01T00:00:00.000Z' },
      cursor: '2026-06-20T10:00:00.000Z|7',
      limit: 25,
    })
    const p = new URLSearchParams(q)
    expect(p.get('actors')).toBe('a,b')
    expect(p.get('from')).toBe('2026-06-01T00:00:00.000Z')
    expect(p.get('cursor')).toBe('2026-06-20T10:00:00.000Z|7')
    expect(p.get('limit')).toBe('25')
    expect(p.get('viewerMemberId')).toBe('m1')
  })

  it('points the page and the export at their routes', () => {
    const input = { workspaceId: 'w1', viewerMemberId: 'm1', filter: EMPTY_AUDIT_FILTER }
    expect(auditApiHref(input)).toMatch(/^\/api\/admin\/audit\?workspaceId=w1/)
    expect(auditExportHref(input, 'csv')).toContain('format=csv')
    expect(auditExportHref(input, 'json')).toContain('format=json')
    expect(auditExportHref(input, 'csv')).not.toContain('cursor=')
  })

  it('trims a target and skips a blank one', () => {
    const trimmed = auditQuery({
      workspaceId: 'w',
      viewerMemberId: '',
      filter: { ...EMPTY_AUDIT_FILTER, target: ' m2 ' },
    })
    expect(trimmed).toContain('target=m2')
    const blank = auditQuery({
      workspaceId: 'w',
      viewerMemberId: '',
      filter: { ...EMPTY_AUDIT_FILTER, target: '  ' },
    })
    expect(blank).not.toContain('target')
  })
})

describe('empty wording', () => {
  it('tells a guest they are not a member, whatever the range', () => {
    expect(emptyMessageKey(null, false, false)).toBe('audit.empty.guest')
    expect(emptyMessageKey('none_in_range', false, true)).toBe('audit.empty.guest')
  })

  it('separates a filtered view from an empty range', () => {
    expect(emptyMessageKey('filters_exclude', true, true)).toBe('audit.empty.filtered')
    expect(emptyMessageKey('none_in_range', true, false)).toBe('audit.empty.none')
    expect(emptyMessageKey(null, true, true)).toBe('audit.empty.filtered')
  })
})

describe('row presentation', () => {
  it('splits an action into area and verb', () => {
    expect(actionParts('member.role.changed')).toEqual({ area: 'member', verb: 'role changed' })
    expect(actionParts('audit.exported')).toEqual({ area: 'audit', verb: 'exported' })
    expect(actionParts('weird')).toEqual({ area: 'weird', verb: 'weird' })
  })

  it('summarises the before and after, and says nothing for a missing side', () => {
    expect(valueDelta(row())).toEqual({
      before: '{"role":"viewer"}',
      after: '{"role":"editor"}',
    })
    expect(valueDelta({ oldValue: null, newValue: null })).toEqual({ before: null, after: null })
    const long = valueDelta({ oldValue: null, newValue: { blob: 'x'.repeat(500) } })
    expect(long.after!.length).toBeLessThanOrEqual(200)
  })

  it('groups rows into days in the reader timezone', () => {
    const rows = [
      row({ id: 3, at: '2026-06-21T09:00:00.000Z' }),
      row({ id: 2, at: '2026-06-21T08:00:00.000Z' }),
      row({ id: 1, at: '2026-06-20T20:00:00.000Z' }),
    ]
    const grouped = groupRowsByDay(rows, 'UTC')
    expect(grouped.map((g) => g.day)).toEqual(['2026-06-21', '2026-06-20'])
    expect(grouped[0]!.rows.map((r) => r.id)).toEqual([3, 2])
  })

  it('uses the reader timezone for the day boundary', () => {
    // 22:00 UTC on the 20th is already the 21st in Cairo (UTC+2 in June).
    expect(dayKey('2026-06-20T22:00:00.000Z', 'UTC')).toBe('2026-06-20')
    expect(dayKey('2026-06-20T22:00:00.000Z', 'Africa/Cairo')).toBe('2026-06-21')
  })
})

describe('range inputs', () => {
  it('formats a local datetime value without seconds', () => {
    const iso = new Date(2026, 5, 20, 9, 5).toISOString()
    expect(toLocalInputValue(iso)).toBe('2026-06-20T09:05')
  })

  it('opens on the retention window ending now', () => {
    // A winter window, so a daylight-saving shift inside it cannot move the expected times.
    const now = new Date(2026, 1, 15, 12, 0).getTime()
    expect(defaultRange(now, 30)).toEqual({ from: '2026-01-16T12:00', to: '2026-02-15T12:00' })
  })
})

describe('pager', () => {
  it('appends pages and stops at the last one', () => {
    const pager = new AuditPager(2)
    const gen = pager.reset()
    expect(pager.append(page({ rows: [row({ id: 2 })], nextCursor: 'c1' }), gen)).toBe(true)
    expect(pager.canLoadMore).toBe(true)
    pager.append(page({ rows: [row({ id: 1 })], nextCursor: null }), gen)
    expect(pager.loaded.map((r) => r.id)).toEqual([2, 1])
    expect(pager.canLoadMore).toBe(false)
  })

  it('never lists the same row twice', () => {
    const pager = new AuditPager()
    const gen = pager.reset()
    pager.append(page({ rows: [row({ id: 2 })], nextCursor: 'c1' }), gen)
    pager.append(page({ rows: [row({ id: 2 }), row({ id: 1 })], nextCursor: null }), gen)
    expect(pager.loaded.map((r) => r.id)).toEqual([2, 1])
  })

  it('drops a page that belongs to a filter the reader already replaced', () => {
    const pager = new AuditPager()
    const first = pager.reset()
    const second = pager.reset()
    expect(pager.append(page({ rows: [row({ id: 9 })] }), first)).toBe(false)
    expect(pager.append(page({ rows: [row({ id: 3 })] }), second)).toBe(true)
    expect(pager.loaded.map((r) => r.id)).toEqual([3])
  })

  it('says when a count is partial', () => {
    expect(countLabel(50, true)).toBe('50+')
    expect(countLabel(12, false)).toBe('12')
  })
})
