import { describe, expect, it } from 'vitest'
import {
  PHYSIO_LIMITS,
  PHYSIO_NOTES_MAX_LENGTH,
  CAFFEINE_CUTOFF_HOURS_BEFORE_BED,
  EXERCISE_OPTIMAL_HOURS_AFTER,
  caffeineCutoffAdvice,
  exerciseNudge,
  isRealCalendarDay,
  physioDateError,
  physioFieldError,
  sleepVsRetention,
  yerkesDodsonZone,
  arousalReading,
  AROUSAL_UNRATED_ADVICE,
} from '../src/physio'

describe('sleepVsRetention', () => {
  it('reports the drop when short-sleep days retain less by >3pp', () => {
    const days = [
      { sleepHours: 5, correctRate: 0.7 },
      { sleepHours: 5.5, correctRate: 0.72 },
      { sleepHours: 8, correctRate: 0.85 },
      { sleepHours: 7, correctRate: 0.87 },
    ]
    const r = sleepVsRetention(days)
    expect(r.nShort).toBe(2)
    expect(r.nRest).toBe(2)
    expect(r.deltaPct).not.toBeNull()
    expect(r.deltaPct).toBeGreaterThan(3)
    expect(r.insight).toMatch(/retention drops/)
    expect(r.insight).toMatch(/<6h-sleep days/)
    expect(r.insight).toMatch(/1[45]/) // 15 percentage points
  })

  it('stays neutral when the gap is small', () => {
    const days = [
      { sleepHours: 5, correctRate: 0.8 },
      { sleepHours: 5.5, correctRate: 0.82 },
      { sleepHours: 8, correctRate: 0.82 },
      { sleepHours: 7, correctRate: 0.8 },
    ]
    const r = sleepVsRetention(days)
    expect(Math.abs(r.deltaPct ?? 0)).toBeLessThanOrEqual(3)
    expect(r.insight).toMatch(/No meaningful sleep effect/)
  })

  it('refuses to overclaim on tiny samples', () => {
    const r = sleepVsRetention([
      { sleepHours: 5, correctRate: 0.1 },
      { sleepHours: 8, correctRate: 0.9 },
    ])
    expect(r.nShort).toBe(1)
    expect(r.insight).toMatch(/Not enough data/)
  })

  it('handles empty input', () => {
    const r = sleepVsRetention([])
    expect(r.shortSleepMean).toBeNull()
    expect(r.restMean).toBeNull()
    expect(r.deltaPct).toBeNull()
    expect(r.insight).toMatch(/Not enough data/)
  })
})

describe('exerciseNudge', () => {
  it('suggests the T+4h window when nothing is logged', () => {
    expect(exerciseNudge(null)).toMatch(/4 hours after learning/)
    expect(exerciseNudge(undefined)).toMatch(/van Dongen/)
    expect(EXERCISE_OPTIMAL_HOURS_AFTER).toBe(4)
  })
  it('confirms the optimal window (3-5h)', () => {
    expect(exerciseNudge(4)).toMatch(/Perfect timing/)
    expect(exerciseNudge(3.5)).toMatch(/Perfect timing/)
  })
  it('nudges later when too early, earlier when too late', () => {
    expect(exerciseNudge(0.5)).toMatch(/landed early/)
    expect(exerciseNudge(9)).toMatch(/landed late/)
  })
})

describe('caffeineCutoffAdvice', () => {
  it('applies the 8h-before-bed rule with wrap-around', () => {
    expect(CAFFEINE_CUTOFF_HOURS_BEFORE_BED).toBe(8)
    expect(caffeineCutoffAdvice(23).cutoffHour).toBe(15)
    expect(caffeineCutoffAdvice(7).cutoffHour).toBe(23)
    expect(caffeineCutoffAdvice(3).cutoffHour).toBe(19)
    expect(caffeineCutoffAdvice(8).cutoffHour).toBe(0)
    expect(caffeineCutoffAdvice(23).advice).toEqual({
      key: 'physiology.log.caffeineAdvice',
      cutoffHour: 15,
      bedtimeHour: 23,
    })
  })
  it('rejects invalid bedtimes', () => {
    expect(() => caffeineCutoffAdvice(24)).toThrow(RangeError)
    expect(() => caffeineCutoffAdvice(-1)).toThrow(RangeError)
    expect(() => caffeineCutoffAdvice(7.5)).toThrow(RangeError)
  })
})

describe('yerkesDodsonZone', () => {
  it('hard tasks need calm arousal (low band)', () => {
    expect(yerkesDodsonZone(4, 'hard').zone).toBe('optimal')
    expect(yerkesDodsonZone(9, 'hard').zone).toBe('overstimulated')
    expect(yerkesDodsonZone(1, 'hard').zone).toBe('understimulated')
  })
  it('easy tasks tolerate high arousal', () => {
    expect(yerkesDodsonZone(8, 'easy').zone).toBe('optimal')
    expect(yerkesDodsonZone(2, 'easy').zone).toBe('understimulated')
  })
  it('moderate tasks sit in the middle band', () => {
    expect(yerkesDodsonZone(6, 'moderate').zone).toBe('optimal')
    expect(yerkesDodsonZone(3, 'moderate').zone).toBe('understimulated')
    expect(yerkesDodsonZone(9, 'moderate').zone).toBe('overstimulated')
  })
  it('every zone comes with actionable advice', () => {
    for (const d of ['easy', 'moderate', 'hard'] as const) {
      for (const a of [2, 6, 10]) {
        const r = yerkesDodsonZone(a, d)
        expect(['understimulated', 'optimal', 'overstimulated']).toContain(r.zone)
        expect(r.advice.length).toBeGreaterThan(10)
      }
    }
  })
  it('rejects out-of-range arousal', () => {
    expect(() => yerkesDodsonZone(0, 'easy')).toThrow(RangeError)
    expect(() => yerkesDodsonZone(11, 'easy')).toThrow(RangeError)
  })
})

describe('PHYSIO_LIMITS', () => {
  it('holds the accepted range for each field', () => {
    expect(PHYSIO_LIMITS.sleepHours).toEqual({ min: 0, max: 24, int: false })
    expect(PHYSIO_LIMITS.sleepQuality).toEqual({ min: 1, max: 5, int: true })
    expect(PHYSIO_LIMITS.exerciseMinutes).toEqual({ min: 0, max: 600, int: true })
    expect(PHYSIO_LIMITS.exerciseHoursAfterLearning).toEqual({ min: 0, max: 48, int: false })
    expect(PHYSIO_LIMITS.caffeineCutoffHour).toEqual({ min: 0, max: 23, int: true })
    expect(PHYSIO_LIMITS.arousal).toEqual({ min: 1, max: 10, int: true })
    expect(PHYSIO_NOTES_MAX_LENGTH).toBe(1000)
  })
})

describe('physioFieldError', () => {
  it('accepts both bounds and rejects values outside them', () => {
    expect(physioFieldError('sleepHours', 0)).toBeNull()
    expect(physioFieldError('sleepHours', 24)).toBeNull()
    expect(physioFieldError('sleepHours', 25)).toMatch(/between 0 and 24/)
    expect(physioFieldError('sleepQuality', 0)).toMatch(/between 1 and 5/)
    expect(physioFieldError('caffeineCutoffHour', 24)).toMatch(/between 0 and 23/)
    expect(physioFieldError('exerciseMinutes', 601)).toMatch(/between 0 and 600/)
  })

  it('rejects fractions on whole-number fields and non-finite input', () => {
    expect(physioFieldError('sleepQuality', 3.5)).toMatch(/whole number/)
    expect(physioFieldError('arousal', 5.5)).toMatch(/whole number/)
    expect(physioFieldError('sleepHours', 7.25)).toBeNull()
    expect(physioFieldError('sleepHours', Number.NaN)).toMatch(/must be a number/)
  })
})

describe('physioDateError', () => {
  it('accepts today and earlier days', () => {
    expect(physioDateError('2026-11-29', '2026-11-29')).toBeNull()
    expect(physioDateError('2026-11-28', '2026-11-29')).toBeNull()
  })

  it('rejects a future day and a day that does not exist', () => {
    expect(physioDateError('2026-11-30', '2026-11-29')).toBe('date cannot be in the future')
    expect(physioDateError('2026-99-99', '2026-11-29')).toMatch(/real YYYY-MM-DD/)
    expect(physioDateError('2026-02-30', '2026-11-29')).toMatch(/real YYYY-MM-DD/)
    expect(isRealCalendarDay('2024-02-29')).toBe(true)
    expect(isRealCalendarDay('2026-02-29')).toBe(false)
  })
})

describe('arousalReading', () => {
  it('says unrated when nothing is logged instead of assuming a middle value', () => {
    for (const none of [null, undefined]) {
      expect(arousalReading(none, 'moderate')).toEqual({
        zone: 'unrated',
        advice: AROUSAL_UNRATED_ADVICE,
      })
    }
  })
  it('matches yerkesDodsonZone for a logged rating', () => {
    expect(arousalReading(6, 'moderate')).toEqual(yerkesDodsonZone(6, 'moderate'))
    expect(arousalReading(2, 'hard')).toEqual(yerkesDodsonZone(2, 'hard'))
  })
})
