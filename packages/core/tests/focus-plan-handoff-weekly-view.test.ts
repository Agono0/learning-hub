/** Weekly view of planned versus done (AMB-1805). */
import { describe, expect, it } from 'vitest'
import {
  completionPercentage,
  dayNumbers,
  grade,
  totalIsHonest,
  weekStart,
} from '../src/focus/plan-handoff/weekly-view'

const numbers = dayNumbers({
  day: '2026-12-01',
  plannedMinutes: 60,
  completedBlocks: 1,
  sessions: [
    { minutes: 30, blockId: 'b1' },
    { minutes: 20, blockId: null },
  ],
})

describe('AMB-1805 weekly view', () => {
  it('gives three plain numbers per day', () => {
    expect(numbers).toEqual({
      day: '2026-12-01',
      plannedMinutes: 60,
      focusedMinutes: 50,
      completedBlocks: 1,
      unplannedMinutes: 20,
    })
  })

  it('shows zeros for a day without a plan', () => {
    expect(
      dayNumbers({ day: '2026-12-02', plannedMinutes: 0, sessions: [], completedBlocks: 0 }),
    ).toMatchObject({
      focusedMinutes: 0,
      completedBlocks: 0,
    })
  })

  it('has no percentage and no grade', () => {
    expect(completionPercentage()).toBeNull()
    expect(grade()).toBeNull()
  })

  it('counts unplanned time inside the total', () => {
    expect(totalIsHonest(numbers)).toBe(true)
    expect(totalIsHonest({ ...numbers, focusedMinutes: 10, unplannedMinutes: 20 })).toBe(false)
  })

  it('uses the chosen first day of the week', () => {
    expect(weekStart(6, 1)).toBe(6)
    expect(weekStart(9, 1)).toBe(1)
  })
})
