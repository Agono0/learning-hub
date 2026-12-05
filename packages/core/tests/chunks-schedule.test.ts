import { describe, expect, it } from 'vitest'
import {
  overdue,
  overdueNotice,
  reminderFor,
  setTarget,
  spreadEvenly,
  todayKey,
} from '../src/chunks/schedule'

const PARTS = [
  { id: 'a', name: 'A' },
  { id: 'b', name: 'B' },
  { id: 'c', name: 'C' },
]

describe('even spread (TKN-002 rule 1)', () => {
  it('puts the parts across the days, first on the first day and last on the last', () => {
    const goals = spreadEvenly(PARTS, '2026-12-02', '2026-12-08')
    expect(goals.map((goal) => goal.dayKey)).toEqual(['2026-12-02', '2026-12-05', '2026-12-08'])
  })

  it('gives a single part the first day rather than dividing by zero', () => {
    expect(spreadEvenly([PARTS[0]!], '2026-12-02', '2026-12-08')[0]!.dayKey).toBe('2026-12-02')
  })

  it('keeps every part on the first day when the window is one day', () => {
    const goals = spreadEvenly(PARTS, '2026-12-02', '2026-12-02')
    expect(goals.map((goal) => goal.dayKey)).toEqual(['2026-12-02', '2026-12-02', '2026-12-02'])
  })

  it('does not go backwards when the end is before the start', () => {
    const goals = spreadEvenly(PARTS, '2026-12-08', '2026-12-02')
    expect(goals.every((goal) => goal.dayKey === '2026-12-08')).toBe(true)
  })
})

describe('editing a target (TKN-002 rule 2)', () => {
  it('changes one part and leaves the rest', () => {
    const goals = spreadEvenly(PARTS, '2026-12-02', '2026-12-08')
    const edited = setTarget(goals, 'b', '2026-12-09')
    expect(edited.map((goal) => goal.dayKey)).toEqual(['2026-12-02', '2026-12-09', '2026-12-08'])
  })
})

describe('overdue (TKN-002 rule 3)', () => {
  const goals = spreadEvenly(PARTS, '2026-12-02', '2026-12-08')

  it('counts a past day as late and today as not late', () => {
    expect(overdue(goals, '2026-12-05').map((goal) => goal.name)).toEqual(['A'])
    expect(overdue(goals, '2026-12-02')).toEqual([])
  })

  it('names the count and the earliest late day', () => {
    expect(overdueNotice(goals, '2026-12-08')).toEqual({
      key: 'l6.chunks.overdue',
      count: 2,
      dayKey: '2026-12-02',
    })
    expect(overdueNotice(goals, '2026-12-01')).toBeNull()
  })

  it('carries the day in the reminder so the text can name it', () => {
    expect(reminderFor(goals[1]!)).toEqual({ key: 'l6.chunks.reminder', dayKey: '2026-12-05' })
  })
})

describe('the reader zone (TKN-002 rule 4)', () => {
  it('takes today from the reader zone, not from UTC', () => {
    const late = new Date('2026-12-02T22:30:00Z')
    expect(todayKey(late, 'UTC')).toBe('2026-12-02')
    expect(todayKey(late, 'Africa/Cairo')).toBe('2026-12-03')
  })
})
