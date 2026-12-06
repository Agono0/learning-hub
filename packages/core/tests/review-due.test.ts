import { describe, expect, it } from 'vitest'
import {
  daysUntil,
  dueLabelKey,
  dueStatus,
  inQuietHours,
  localDate,
  localMinute,
  markDone,
  reminders,
  type ReviewDue,
} from '../src/reading/review-due'

const CAIRO = 'Africa/Cairo'

function due(overrides: Partial<ReviewDue> = {}): ReviewDue {
  return {
    dueAt: '2026-12-10T21:59:00.000Z',
    timeZone: CAIRO,
    reviewers: [
      { id: 'a', name: 'Mona', optedIn: true, doneAt: null },
      { id: 'b', name: 'Yara', optedIn: false, doneAt: null },
      { id: 'c', name: 'Omar', optedIn: true, doneAt: '2026-12-05T08:00:00.000Z' },
    ],
    ...overrides,
  }
}

describe('review due dates', () => {
  it('reads a calendar day in the review zone, not in UTC', () => {
    expect(localDate('2026-12-05T22:30:00.000Z', CAIRO)).toBe('2026-12-06')
    expect(localDate('2026-12-05T21:30:00.000Z', CAIRO)).toBe('2026-12-05')
    expect(localDate('not a date', CAIRO)).toBeNull()
  })

  it('reads minutes after local midnight', () => {
    expect(localMinute('2026-12-05T21:00:00.000Z', CAIRO)).toBe(23 * 60)
    expect(localMinute('2026-12-05T10:00:00.000Z', CAIRO)).toBe(12 * 60)
  })

  it('counts whole days to the due day and goes negative once overdue', () => {
    expect(daysUntil(due(), '2026-12-05T10:00:00.000Z')).toBe(5)
    expect(daysUntil(due(), '2026-12-12T10:00:00.000Z')).toBe(-2)
  })

  it('labels the day the way a reader would say it', () => {
    expect(dueLabelKey(-1)).toBe('review.due.overdue')
    expect(dueLabelKey(0)).toBe('review.due.today')
    expect(dueLabelKey(1)).toBe('review.due.tomorrow')
    expect(dueLabelKey(4)).toBe('review.due.inDays')
  })

  it('treats a quiet window that wraps midnight as one window', () => {
    const quiet = { startMinute: 22 * 60, endMinute: 7 * 60 }
    expect(inQuietHours('2026-12-05T21:00:00.000Z', CAIRO, quiet)).toBe(true)
    expect(inQuietHours('2026-12-05T03:00:00.000Z', CAIRO, quiet)).toBe(true)
    expect(inQuietHours('2026-12-05T10:00:00.000Z', CAIRO, quiet)).toBe(false)
    expect(inQuietHours('2026-12-05T21:00:00.000Z', CAIRO, null)).toBe(false)
  })

  it('reminds only the reviewers who opted in and are not done', () => {
    const result = reminders(due(), '2026-12-05T10:00:00.000Z', { shared: true })
    expect(result).toEqual({ ok: true, reviewerIds: ['a'] })
  })

  it('holds every reminder back inside quiet hours rather than sending it late', () => {
    const result = reminders(due(), '2026-12-05T21:00:00.000Z', {
      shared: true,
      quiet: { startMinute: 22 * 60, endMinute: 7 * 60 },
    })
    expect(result).toEqual({ ok: false, reason: 'quiet-hours' })
  })

  it('sends nothing once every reviewer is done, and nothing at all for a private review', () => {
    const done = markDone(
      markDone(due(), 'a', '2026-12-05T09:00:00.000Z'),
      'b',
      '2026-12-05T09:00:00.000Z',
    )
    expect(reminders(done, '2026-12-05T10:00:00.000Z', { shared: true })).toEqual({
      ok: false,
      reason: 'finished',
    })
    expect(reminders(due(), '2026-12-05T10:00:00.000Z', { shared: false })).toEqual({
      ok: true,
      reviewerIds: [],
    })
  })

  it('tells the owner how the review stands', () => {
    expect(dueStatus(due(), '2026-12-05T10:00:00.000Z')).toEqual({
      days: 5,
      done: 1,
      outstanding: 2,
      finished: false,
    })
  })
})
