/**
 * PLN-126 — capacity is stated once: study hours per weekday, a separate review ceiling, days with
 * no capacity allowed, and a change that never touches existing blocks.
 */
import { describe, expect, it } from 'vitest'
import {
  availableWeekdays,
  capacityMinutes,
  capacitySummary,
  DEFAULT_STUDY_CAPACITY,
  DEFAULT_STUDY_WINDOW,
  normalizeCapacity,
  unavailableWeekdays,
  weeklyCapacityMinutes,
} from '../src/planner/capacity'

const window = (startMinute: number, endMinute: number) => ({ startMinute, endMinute })

describe('capacity figures', () => {
  it('counts the minutes of a day and of a week', () => {
    expect(capacityMinutes(window(540, 1260))).toBe(720)
    expect(capacityMinutes(null)).toBe(0)
    expect(weeklyCapacityMinutes(DEFAULT_STUDY_CAPACITY)).toBe(720 * 7)
  })

  it('names the weekdays with no capacity and keeps the rest available', () => {
    const capacity = {
      hours: [window(540, 1260), null, window(540, 1260), null, null, window(540, 1260), null],
      reviewCeiling: 30,
    }
    expect(availableWeekdays(capacity)).toEqual([0, 2, 5])
    expect(unavailableWeekdays(capacity)).toEqual([1, 3, 4, 6])
    const summary = capacitySummary(capacity)
    expect(summary.availableDays).toBe(3)
    expect(summary.minutesPerWeek).toBe(2160)
    expect(summary.minutesPerDay).toBe(720)
    expect(summary.unavailableDays).toEqual(['Monday', 'Wednesday', 'Thursday', 'Saturday'])
  })

  it('keeps the review ceiling separate from the study hours', () => {
    const summary = capacitySummary({ ...DEFAULT_STUDY_CAPACITY, reviewCeiling: 45 })
    expect(summary.reviewCeiling).toBe(45)
    expect(summary.minutesPerWeek).toBe(720 * 7)
  })

  it('states wall-clock minutes, so a daylight-saving change does not move them', () => {
    // 09:00 to 21:00 is twelve hours of the learner's own day whatever the offset does.
    expect(capacityMinutes(DEFAULT_STUDY_WINDOW)).toBe(12 * 60)
  })
})

describe('normalizeCapacity', () => {
  it('accepts a capacity with an unavailable day', () => {
    const result = normalizeCapacity({
      hours: [window(540, 1260), null, window(540, 1260), null, null, window(540, 1260), null],
      reviewCeiling: 20,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.capacity.reviewCeiling).toBe(20)
    expect(result.capacity.hours[1]).toBeNull()
  })

  it('refuses a window that ends before it starts, a day outside the clock and a bad ceiling', () => {
    const base = [window(540, 1260), null, null, null, null, null, null]
    expect(
      normalizeCapacity({ hours: [window(600, 600), ...base.slice(1)], reviewCeiling: 20 }).ok,
    ).toBe(false)
    expect(
      normalizeCapacity({ hours: [window(0, 2000), ...base.slice(1)], reviewCeiling: 20 }).ok,
    ).toBe(false)
    expect(normalizeCapacity({ hours: base, reviewCeiling: 0 }).ok).toBe(false)
    expect(normalizeCapacity({ hours: base, reviewCeiling: 501 }).ok).toBe(false)
    expect(
      normalizeCapacity({ hours: [null, null, null, null, null, null, null], reviewCeiling: 20 })
        .ok,
    ).toBe(false)
  })

  it('refuses a wrong number of weekdays', () => {
    expect(normalizeCapacity({ hours: [window(540, 1260)], reviewCeiling: 20 }).ok).toBe(false)
  })
})
