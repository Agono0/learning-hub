/** Reviewing habit linked sessions (spec 08 file 33, AMB-405). */
import { describe, expect, it } from 'vitest'
import {
  PRIVATE_NOTE,
  REVIEW_DAYS,
  afterRename,
  exportTable,
  habitTimes,
  readsHabitSchedule,
  showsCompletionRate,
  withinWindow,
} from '../src/focus/habit-link/review'

const habits = [
  { id: 1, name: 'Read' },
  { id: 2, name: 'Walk' },
]
const sessions = [
  { habitId: 1, minutes: 20, private: false },
  { habitId: 1, minutes: 25, private: false },
  { habitId: 1, minutes: 60, private: true },
  { habitId: 2, minutes: 15, private: false },
]

describe('time per habit', () => {
  it('sums the time, leaves private sessions out and shows zero for a habit with none', () => {
    const times = habitTimes([...habits, { id: 3, name: 'Stretch' }], sessions)
    expect(times).toEqual([
      { habitId: 1, habitName: 'Read', minutes: 45 },
      { habitId: 2, habitName: 'Walk', minutes: 15 },
      { habitId: 3, habitName: 'Stretch', minutes: 0 },
    ])
    expect(PRIVATE_NOTE).toMatch(/Private sessions/)
  })

  it('covers thirty days and shows no rate or comparison', () => {
    expect(REVIEW_DAYS).toBe(30)
    expect(showsCompletionRate()).toBe(false)
    expect(withinWindow(new Array(30).fill({ day: '2026-12-01', minutes: 1 }))).toBe(true)
    expect(withinWindow(new Array(31).fill({ day: '2026-12-01', minutes: 1 }))).toBe(false)
  })

  it('reads session records only', () => {
    expect(readsHabitSchedule()).toBe(false)
  })
})

describe('renaming and export', () => {
  it('keeps the time and shows the new name', () => {
    const time = { habitId: 1, habitName: 'Read', minutes: 45 }
    expect(afterRename(time, 'Read a book')).toEqual({
      habitId: 1,
      habitName: 'Read a book',
      minutes: 45,
    })
  })

  it('exports a plain table of names and durations', () => {
    expect(exportTable([{ habitId: 1, habitName: 'Read', minutes: 45 }])).toEqual(['Read\t45 min'])
  })
})
