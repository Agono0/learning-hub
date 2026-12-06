import { describe, expect, it } from 'vitest'
import {
  REVIEW_STATUSES,
  byStatus,
  counts,
  isReviewStatus,
  outstanding,
  settled,
  statusLabelKey,
  transition,
  type ReviewMark,
} from '../src/reading/review-status'

const mark: ReviewMark = {
  id: 'm1',
  page: 4,
  number: 1,
  quote: 'a highlighted sentence',
  status: 'open',
  log: [],
}

describe('review status', () => {
  it('has four statuses', () => {
    expect(REVIEW_STATUSES).toEqual(['open', 'accepted', 'rejected', 'done'])
    expect(isReviewStatus('accepted')).toBe(true)
    expect(isReviewStatus('approved')).toBe(false)
  })

  it('writes a log line with who changed it and when', () => {
    const result = transition(mark, 'accepted', 'Mona', '2026-12-05T10:00:00.000Z')
    if (!result.ok) throw new Error(result.reason)
    expect(result.changed).toBe(true)
    expect(result.mark.status).toBe('accepted')
    expect(result.mark.log).toEqual([
      { from: 'open', to: 'accepted', by: 'Mona', at: '2026-12-05T10:00:00.000Z' },
    ])
  })

  it('does not log a change to the status it already has', () => {
    const result = transition(mark, 'open', 'Mona', '2026-12-05T10:00:00.000Z')
    if (!result.ok) throw new Error(result.reason)
    expect(result.changed).toBe(false)
    expect(result.mark.log).toEqual([])
  })

  it('allows a settled comment to be reopened, and logs the reopen', () => {
    const accepted = transition(mark, 'done', 'Mona', '2026-12-05T10:00:00.000Z')
    if (!accepted.ok) throw new Error(accepted.reason)
    const reopened = transition(accepted.mark, 'open', 'Yara', '2026-12-06T09:00:00.000Z')
    if (!reopened.ok) throw new Error(reopened.reason)
    expect(reopened.mark.status).toBe('open')
    expect(reopened.mark.log.map((line) => line.to)).toEqual(['done', 'open'])
  })

  it('refuses a status it does not have, and a change with no name on it', () => {
    // @ts-expect-error the runtime check is the point of the test
    expect(transition(mark, 'approved', 'Mona', '2026-12-05T10:00:00.000Z')).toEqual({
      ok: false,
      reason: 'unknown-status',
    })
    expect(transition(mark, 'done', '  ', '2026-12-05T10:00:00.000Z')).toEqual({
      ok: false,
      reason: 'missing-actor',
    })
  })

  it('counts every status and filters by one', () => {
    const marks: ReviewMark[] = [
      mark,
      { ...mark, id: 'm2', number: 2, status: 'accepted' },
      { ...mark, id: 'm3', number: 3, status: 'done' },
      { ...mark, id: 'm4', number: 4, status: 'done' },
    ]
    expect(counts(marks)).toEqual({ open: 1, accepted: 1, rejected: 0, done: 2 })
    expect(byStatus(marks, 'done').map((entry) => entry.id)).toEqual(['m3', 'm4'])
    expect(outstanding(marks).map((entry) => entry.id)).toEqual(['m1'])
    expect(settled(marks)).toBe(false)
  })

  it('names a status through the catalog', () => {
    expect(statusLabelKey('rejected')).toBe('review.status.rejected')
  })
})
