/**
 * Page status, review and freshness rules (spec 04.35 PGS-460 to PGS-465): the status list checks,
 * review request checks, how votes add up, overdue days, interval clocks and verification state.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_STATUSES,
  statusChangeRefused,
  statusSearchMatches,
  validateStatusList,
  type StatusValue,
} from '../src/pages/status'
import {
  approvalsFlagged,
  overdueDays,
  reviewStateFor,
  statusForReview,
  validateReviewRequest,
} from '../src/pages/review'
import { freshnessView, verifiedState, verifiedUntilFrom } from '../src/pages/freshness'

const DAY = 86_400_000
const defaults = (): StatusValue[] =>
  DEFAULT_STATUSES.map((d, position) => ({ ...d, label: '', position }))

describe('status list', () => {
  it('accepts the defaults and refuses a missing default or a ninth value', () => {
    expect(validateStatusList(defaults())).toBeNull()
    expect(validateStatusList(defaults().slice(1))).toBe('missing-default')
    const extra = (n: number): StatusValue[] =>
      Array.from({ length: n }, (_, i) => ({
        key: `custom-${i}`,
        label: `Custom ${i}`,
        color: 'sky',
        position: 10 + i,
      }))
    expect(validateStatusList([...defaults(), ...extra(3)])).toBeNull()
    expect(validateStatusList([...defaults(), ...extra(4)])).toBe('too-many')
  })

  it('refuses approving by hand while a review is open and finds status by key or label', () => {
    expect(statusChangeRefused({ to: 'approved', reviewOpen: true })).toBe('review-open')
    expect(statusChangeRefused({ to: 'draft', reviewOpen: true })).toBeNull()
    const list = defaults().map((v) => (v.key === 'draft' ? { ...v, label: 'Sketch' } : v))
    expect(statusSearchMatches(list, 'sketch')).toBe('draft')
    expect(statusSearchMatches(list, 'approved')).toBe('approved')
    expect(statusSearchMatches(list, 'nope')).toBeNull()
  })
})

describe('review rules', () => {
  it('validates reviewers, note and due day', () => {
    expect(validateReviewRequest({ reviewers: [] })).toBe('no-reviewers')
    expect(validateReviewRequest({ reviewers: ['a', 'a'] })).toBe('duplicate-reviewer')
    expect(
      validateReviewRequest({ reviewers: Array.from({ length: 11 }, (_, i) => `r${i}`) }),
    ).toBe('too-many-reviewers')
    expect(validateReviewRequest({ reviewers: ['a'], dueDate: '2026-02-30x' })).toBe('bad-due-date')
    expect(validateReviewRequest({ reviewers: ['a'], note: 'x'.repeat(301) })).toBe('note-too-long')
    expect(validateReviewRequest({ reviewers: ['a'], dueDate: '2026-12-05' })).toBeNull()
  })

  it('adds votes up: one request for changes wins, all approvals approve', () => {
    expect(reviewStateFor([{ vote: 'approve' }, { vote: 'pending' }])).toBe('open')
    expect(reviewStateFor([{ vote: 'approve' }, { vote: 'approve' }])).toBe('approved')
    expect(reviewStateFor([{ vote: 'approve' }, { vote: 'changes' }])).toBe('changes')
    expect(reviewStateFor([{ vote: 'approve' }], 'canceled')).toBe('canceled')
    expect(statusForReview('open')).toBe('in-review')
    expect(statusForReview('approved')).toBe('approved')
    expect(statusForReview('changes')).toBeNull()
  })

  it('counts overdue days only once the due day ends and flags stale approvals', () => {
    expect(overdueDays('2026-12-01', '2026-12-01')).toBe(0)
    expect(overdueDays('2026-12-01', '2026-12-04')).toBe(3)
    expect(overdueDays(null, '2026-12-04')).toBe(0)
    const votes = [{ userId: 'a', vote: 'approve' as const, comment: null, votedAt: 100 }]
    expect(approvalsFlagged({ votes, pageUpdatedAt: 200, requestedPageUpdatedAt: 50 })).toBe(true)
    expect(approvalsFlagged({ votes, pageUpdatedAt: 50, requestedPageUpdatedAt: 50 })).toBe(false)
  })
})

describe('freshness and verification', () => {
  it('marks a page outdated once its interval ends, and never without an interval', () => {
    const base = { createdAt: 0, lastReviewedAt: null }
    expect(freshnessView({ ...base, intervalDays: null, now: 400 * DAY }).outdated).toBe(false)
    expect(freshnessView({ ...base, intervalDays: 30, now: 29 * DAY }).outdated).toBe(false)
    const late = freshnessView({ ...base, intervalDays: 30, now: 35 * DAY })
    expect(late).toMatchObject({ outdated: true, overdueDays: 5, dueAt: 30 * DAY })
    expect(
      freshnessView({ createdAt: 0, lastReviewedAt: 34 * DAY, intervalDays: 30, now: 35 * DAY })
        .outdated,
    ).toBe(false)
  })

  it('verifies for a listed length, expires, and drops on an edit by someone else', () => {
    expect(verifiedUntilFrom(0, 45)).toBeNull()
    const until = verifiedUntilFrom(0, 30)!
    const input = { verifiedBy: 'me', verifiedAt: 0, verifiedUntil: until, editsSince: [] }
    expect(verifiedState({ ...input, now: DAY })).toBe('verified')
    expect(verifiedState({ ...input, now: 31 * DAY })).toBe('expired')
    expect(
      verifiedState({ ...input, editsSince: [{ actorId: 'other', at: DAY }], now: 2 * DAY }),
    ).toBe('invalidated')
    expect(
      verifiedState({ ...input, editsSince: [{ actorId: 'me', at: DAY }], now: 2 * DAY }),
    ).toBe('verified')
    expect(verifiedState({ ...input, verifiedBy: null, now: DAY })).toBe('none')
  })
})
