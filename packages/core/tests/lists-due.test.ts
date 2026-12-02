import { describe, expect, it } from 'vitest'
import {
  dueFor,
  dueFromTimetable,
  overdue,
  overdueText,
  reminderFor,
  setDue,
  todayKey,
} from '../src/lists/due'

const ENTRIES = [
  { listId: 'l1', docId: null, dayKey: '2026-12-02' },
  { listId: 'l1', docId: 'd1', dayKey: '2026-12-05' },
]

describe('due days (RLE-003 rules 1 and 2)', () => {
  it('prefers the reading own day over its list day', () => {
    expect(dueFor(ENTRIES, 'l1', 'd1')).toBe('2026-12-05')
    expect(dueFor(ENTRIES, 'l1', 'd9')).toBe('2026-12-02')
    expect(dueFor(ENTRIES, 'l2', 'd9')).toBeNull()
  })

  it('takes today from the reader zone', () => {
    const late = new Date('2026-12-02T22:30:00Z')
    expect(todayKey(late, 'UTC')).toBe('2026-12-02')
    expect(todayKey(late, 'Africa/Cairo')).toBe('2026-12-03')
  })

  it('clears a due day instead of storing an empty one', () => {
    expect(setDue(ENTRIES, 'l1', 'd1', null)).toHaveLength(1)
    expect(setDue(ENTRIES, 'l1', 'd1', '  ')).toHaveLength(1)
  })
})

describe('overdue (RLE-003 rules 3 and 4)', () => {
  it('counts a past day and not today', () => {
    expect(overdue(ENTRIES, '2026-12-02')).toEqual([])
    expect(overdue(ENTRIES, '2026-12-06')).toHaveLength(2)
  })

  it('names the count and the earliest late day', () => {
    expect(overdueText(ENTRIES, '2026-12-06')).toEqual({
      key: 'l6.lists.overdue',
      count: 2,
      dayKey: '2026-12-02',
    })
    expect(overdueText(ENTRIES, '2026-12-01')).toBeNull()
  })

  it('takes a day from the timetable rather than inventing one', () => {
    expect(dueFromTimetable({ dayKey: '2026-12-09' })).toBe('2026-12-09')
  })

  it('carries the day in the reminder', () => {
    expect(reminderFor(ENTRIES[1]!)).toEqual({ key: 'l6.lists.reminder', dayKey: '2026-12-05' })
  })
})
