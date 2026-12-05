/**
 * Lighter and rest days by weekday (spec 10.84, LWD-001 to LWD-003). The pattern is validated, a
 * lighter day halves the review limit, a rest day lifts it and reads as met, and the preview moves
 * no card and is honest about decks with no limit.
 */
import { describe, expect, it } from 'vitest'
import {
  LIGHTER_SHARE,
  defaultWeeklyPattern,
  lighterCap,
  markForDay,
  parseWeeklyPattern,
  patternIsDefault,
  patternsEqual,
  planDay,
  planDays,
  previewPatternChange,
  reviewCapForMark,
  targetForMark,
  weeklyReviewTarget,
  type WeeklyPattern,
} from '../src/decks/weekly-pattern'

// 2026-12-06 is a Sunday; 2026-12-07 a Monday.
const SUNDAY = '2026-12-06'
const MONDAY = '2026-12-07'

function pattern(marks: Partial<Record<number, 'normal' | 'lighter' | 'rest'>>): WeeklyPattern {
  return Array.from({ length: 7 }, (_, i) => marks[i] ?? 'normal')
}

describe('the pattern itself', () => {
  it('defaults to seven normal days and a missing pattern is the default', () => {
    expect(defaultWeeklyPattern()).toEqual(Array(7).fill('normal'))
    const parsed = parseWeeklyPattern(null)
    expect(parsed).toEqual({ ok: true, pattern: Array(7).fill('normal') })
    expect(patternIsDefault(defaultWeeklyPattern())).toBe(true)
  })

  it('needs exactly seven marks, each one of the three kinds', () => {
    expect(parseWeeklyPattern(['normal', 'rest'])).toMatchObject({ ok: false })
    expect(parseWeeklyPattern(Array(8).fill('normal'))).toMatchObject({ ok: false })
    expect(
      parseWeeklyPattern(['normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'off']),
    ).toMatchObject({ ok: false })
    expect(parseWeeklyPattern('normal')).toMatchObject({ ok: false })
    expect(parseWeeklyPattern(pattern({ 1: 'lighter', 0: 'rest' }))).toMatchObject({ ok: true })
  })

  it('refuses an all-rest week, because there would be no day to study on', () => {
    const allRest = Array(7).fill('rest')
    const result = parseWeeklyPattern(allRest)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/at least one weekday/)
    // Six rest days and one lighter day is allowed.
    expect(parseWeeklyPattern([...Array(6).fill('rest'), 'lighter']).ok).toBe(true)
  })

  it('returns a copy, so the caller cannot change the stored shape by accident', () => {
    const input = pattern({ 3: 'rest' })
    const result = parseWeeklyPattern(input)
    expect(result.ok && result.pattern).not.toBe(input)
    expect(patternsEqual(pattern({ 3: 'rest' }), pattern({ 3: 'rest' }))).toBe(true)
    expect(patternsEqual(pattern({ 3: 'rest' }), pattern({ 4: 'rest' }))).toBe(false)
  })
})

describe('the day a key falls on', () => {
  it('reads the weekday from the learner day key, not the clock', () => {
    const p = pattern({ 0: 'rest', 1: 'lighter' })
    expect(markForDay(p, SUNDAY)).toBe('rest')
    expect(markForDay(p, MONDAY)).toBe('lighter')
    expect(markForDay(p, '2026-12-08')).toBe('normal')
  })
})

describe('a lighter day (LWD-001 rule 2)', () => {
  it('is half the review limit, rounded up and never below one', () => {
    expect(LIGHTER_SHARE).toBe(0.5)
    expect(lighterCap(50)).toBe(25)
    expect(lighterCap(7)).toBe(4)
    expect(lighterCap(1)).toBe(1)
    expect(lighterCap(0)).toBe(1)
  })

  it('leaves a normal day at the full limit and an uncapped deck uncapped', () => {
    expect(reviewCapForMark(40, 'normal')).toBe(40)
    expect(reviewCapForMark(40, 'lighter')).toBe(20)
    expect(reviewCapForMark(null, 'lighter')).toBeNull()
    expect(reviewCapForMark(null, 'normal')).toBeNull()
  })
})

describe('a rest day (LWD-002 rules 1 to 3)', () => {
  it('lifts the hard review limit so rest never blocks studying', () => {
    expect(reviewCapForMark(40, 'rest')).toBeNull()
  })

  it('targets zero, reads as met from the start, and targets no new cards', () => {
    expect(targetForMark(40, 'rest')).toEqual({ target: 0, metEarly: true, newCardTarget: 0 })
    expect(targetForMark(null, 'rest')).toEqual({ target: 0, metEarly: true, newCardTarget: 0 })
  })

  it('a planned rest day keeps no review limit and no mark on the cards', () => {
    const plan = planDay(40, pattern({ 0: 'rest' }), SUNDAY)
    expect(plan.reviewCap).toBeNull()
    expect(plan.metEarly).toBe(true)
    expect(plan.target).toBe(0)
  })
})

describe('a deck with no daily limit (LWD-003 honesty rule)', () => {
  it('has no number to shrink, so the target is null and the week has no total', () => {
    const plan = planDay(null, pattern({ 1: 'lighter' }), MONDAY)
    expect(plan.target).toBeNull()
    expect(plan.reviewCap).toBeNull()
    expect(targetForMark(null, 'lighter').target).toBeNull()
    expect(weeklyReviewTarget(null, pattern({ 1: 'lighter' }))).toBeNull()
  })
})

describe('the two-week plan and the week total', () => {
  it('plans consecutive days from the start day, inclusive', () => {
    const days = planDays(20, defaultWeeklyPattern(), SUNDAY, 14)
    expect(days).toHaveLength(14)
    expect(days[0]!.dayKey).toBe(SUNDAY)
    expect(days[13]!.dayKey).toBe('2026-12-19')
    expect(days.every((d) => d.target === 20)).toBe(true)
  })

  it('sums the seven day targets for the week, counting rest as zero', () => {
    // 20 normal and lighter days: 5 normal days at 20, 1 lighter day at 10, 1 rest day at 0.
    const p = pattern({ 0: 'rest', 1: 'lighter' })
    expect(weeklyReviewTarget(20, p)).toBe(5 * 20 + 10 + 0)
    expect(weeklyReviewTarget(20, defaultWeeklyPattern())).toBe(140)
  })
})

describe('the change preview (LWD-003 rule 3)', () => {
  it('shows which coming days change and moves no card', () => {
    const preview = previewPatternChange(
      20,
      defaultWeeklyPattern(),
      pattern({ 0: 'rest' }),
      SUNDAY,
      14,
    )
    expect(preview.cardsMoved).toBe(0)
    expect(preview.changedDays).toBe(2)
    expect(preview.rows[0]!.changed).toBe(true)
    expect(preview.rows[0]!.after.mark).toBe('rest')
    expect(preview.rows[1]!.changed).toBe(false)
    expect(preview.weeklyBefore).toBe(140)
    expect(preview.weeklyAfter).toBe(120)
  })

  it('reports nothing changed when the pattern is the same', () => {
    const same = previewPatternChange(20, defaultWeeklyPattern(), defaultWeeklyPattern(), SUNDAY)
    expect(same.changedDays).toBe(0)
  })

  it('reports no week number for an uncapped deck', () => {
    const preview = previewPatternChange(
      null,
      defaultWeeklyPattern(),
      pattern({ 2: 'lighter' }),
      SUNDAY,
    )
    expect(preview.weeklyBefore).toBeNull()
    expect(preview.weeklyAfter).toBeNull()
    // The day kinds still change, so the days are listed, but no number moves.
    expect(preview.changedDays).toBe(2)
    expect(
      preview.rows.every((row) => row.before.target === null && row.after.target === null),
    ).toBe(true)
  })
})
