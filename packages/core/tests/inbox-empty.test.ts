/**
 * The empty inbox (spec 17.14, ITG-007).
 *
 * The tests are the rules: nothing flashes while loading, a filtered empty view is not a cleared
 * inbox, a first visit explains itself, and the badge counts new items only.
 */
import { describe, it, expect } from 'vitest'
import {
  INBOX_CAPTURE_PATHS,
  clearedTodayCount,
  isolateLtr,
  inboxBadgeCount,
  inboxEmptyState,
  type InboxCounts,
} from '../src/capture/inbox-empty'

const counts = (over: Partial<InboxCounts> = {}): InboxCounts => ({
  new: 0,
  accepted: 0,
  deferred: 0,
  discarded: 0,
  clearedToday: 0,
  ...over,
})

describe('inboxEmptyState', () => {
  it('shows nothing while the list is still loading', () => {
    const state = inboxEmptyState({ loading: true, filterActive: false, counts: counts() })
    expect(state.kind).toBe('loading')
    expect(state.show).toBe(false)
  })

  it('explains itself on a first visit, before anything was ever captured', () => {
    const state = inboxEmptyState({ loading: false, filterActive: false, counts: counts() })
    expect(state.kind).toBe('first')
    expect(state.show).toBe(true)
  })

  it('names what was cleared today and what is deferred', () => {
    const state = inboxEmptyState({
      loading: false,
      filterActive: false,
      counts: counts({ accepted: 4, discarded: 2, deferred: 3, clearedToday: 5 }),
      nextDeferred: { title: 'Read the PDF', date: '2026-12-05' },
    })
    expect(state.kind).toBe('cleared')
    expect(state.clearedToday).toBe(5)
    expect(state.deferred).toBe(3)
    expect(state.nextDeferred).toEqual({ title: 'Read the PDF', date: '2026-12-05' })
  })

  it('says nothing new rather than cleared when nothing was cleared today', () => {
    const state = inboxEmptyState({
      loading: false,
      filterActive: false,
      counts: counts({ deferred: 2, accepted: 9, clearedToday: 0 }),
    })
    expect(state.kind).toBe('nothing')
  })

  it('treats an empty filtered view as a filter, not a cleared inbox', () => {
    const state = inboxEmptyState({
      loading: false,
      filterActive: true,
      counts: counts({ accepted: 4, clearedToday: 4 }),
    })
    expect(state.kind).toBe('filtered')
  })

  it('drops the badge when only deferrals remain', () => {
    expect(inboxBadgeCount({ new: 0 })).toBe(0)
    const state = inboxEmptyState({
      loading: false,
      filterActive: false,
      counts: counts({ deferred: 5, clearedToday: 1 }),
    })
    expect(state.badge).toBe(0)
  })

  it('clamps nonsense counts rather than rendering them', () => {
    const state = inboxEmptyState({
      loading: false,
      filterActive: false,
      counts: counts({ new: -3, clearedToday: Number.NaN, deferred: 2.7 }),
    })
    expect(state.badge).toBe(0)
    expect(state.clearedToday).toBe(0)
    expect(state.deferred).toBe(2)
  })

  it('offers the three capture paths', () => {
    expect(INBOX_CAPTURE_PATHS).toHaveLength(3)
  })

  it("counts a capture cleared just before midnight UTC on the reader's own day", () => {
    // 23:30 UTC on 2 Dec is 01:30 on 3 Dec in Cairo (+2). A late-night reader clearing at 01:30 local
    // must see one cleared today, not zero.
    expect(clearedTodayCount(['2026-12-02T23:30:00Z'], '2026-12-03', 'Africa/Cairo')).toBe(1)
    expect(clearedTodayCount(['2026-12-02T23:30:00Z'], '2026-12-02', 'UTC')).toBe(1)
    expect(clearedTodayCount(['2026-12-02T23:30:00Z'], '2026-12-03', 'UTC')).toBe(0)
    expect(clearedTodayCount([null, undefined, 'not a date'], '2026-12-03', 'Africa/Cairo')).toBe(0)
  })

  it('isolates a left-to-right run so an ISO date keeps its order in Arabic', () => {
    expect(isolateLtr('2026-12-05')).toBe('\u20662026-12-05\u2069')
  })
})
