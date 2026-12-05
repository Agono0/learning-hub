import { describe, expect, it } from 'vitest'
import {
  bindingDeadline,
  deadlineInstant,
  deadlineLabel,
  deadlineStanding,
  deadlinesFromLearner,
  hardMovePreview,
  newDeadline,
  proposeDeadlineMove,
} from '../src/planner/deadlines'
import {
  planDayAdd,
  planDayDiff,
  planDayRange,
  planDayWeekday,
  planWeekStart,
  isPlanDay,
} from '../src/planner/plan-days'

describe('PLN-180 deadlines', () => {
  const zone = 'Africa/Cairo'
  it('defaults to soft and validates', () => {
    expect(newDeadline({ id: 'd', label: ' Exam ', day: '2026-12-20' })).toMatchObject({
      kind: 'soft',
      label: 'Exam',
      time: null,
    })
    expect(() => newDeadline({ id: 'd', label: 'x', day: '2026-02-30' })).toThrow()
    expect(() => newDeadline({ id: 'd', label: 'x', day: '2026-02-20', time: '25:00' })).toThrow()
    expect(() => newDeadline({ id: 'd', label: '', day: '2026-02-20' })).toThrow()
  })
  it('end of day is the start of the next day in the zone', () => {
    const d = newDeadline({ id: 'd', label: 'x', day: '2026-12-10' })
    expect(deadlineInstant(d, zone).toISOString()).toBe('2026-12-10T22:00:00.000Z')
    expect(deadlineLabel(d)).toContain('end of day')
  })
  it('missed is a fact of the clock', () => {
    const d = newDeadline({ id: 'd', label: 'x', day: '2026-12-10', time: '10:00' })
    expect(deadlineStanding(d, '2026-12-10T07:00:00Z', zone)).toBe('today')
    expect(deadlineStanding(d, '2026-12-10T08:30:00Z', zone)).toBe('missed')
    expect(deadlineStanding(d, '2026-12-09T08:30:00Z', zone)).toBe('upcoming')
  })
  it('never proposes moving a hard or a missed deadline', () => {
    const hard = newDeadline({ id: 'h', label: 'Exam', day: '2026-12-20', kind: 'hard' })
    expect(proposeDeadlineMove(hard, '2026-12-22', '2026-12-01T00:00:00Z', zone)).toEqual({
      allowed: false,
      reason: 'hard-deadline',
    })
    const soft = newDeadline({ id: 's', label: 'Draft', day: '2026-11-20' })
    expect(proposeDeadlineMove(soft, '2026-12-22', '2026-12-01T00:00:00Z', zone)).toEqual({
      allowed: false,
      reason: 'missed',
    })
  })
  it('a soft move needs a confirmed preview', () => {
    const soft = newDeadline({ id: 's', label: 'Draft', day: '2026-12-20' })
    expect(proposeDeadlineMove(soft, '2026-12-23', '2026-12-01T00:00:00Z', zone)).toMatchObject({
      allowed: true,
      requiresConfirmedPreview: true,
      daysShift: 3,
    })
  })
  it('a hard move is a separate confirm that says what it does', () => {
    const hard = newDeadline({ id: 'h', label: 'Exam', day: '2026-12-20', kind: 'hard' })
    const p = hardMovePreview(hard, '2026-12-25', [
      { day: '2026-12-21', items: 4 },
      { day: '2026-12-26', items: 9 },
    ])
    expect(p.affectedItems).toBe(4)
    expect(p.message).toContain('Nothing moves until you confirm')
    expect(() =>
      hardMovePreview(newDeadline({ id: 's', label: 'x', day: '2026-12-20' }), '2026-12-21', []),
    ).toThrow()
  })
  it('never invents a deadline from a course date', () => {
    const d = newDeadline({ id: 'c', label: 'Course end', day: '2026-12-31' })
    expect(deadlinesFromLearner([{ origin: 'course', deadline: d }])).toEqual([])
  })
  it('binds to the nearest live deadline, hard first on a tie', () => {
    const a = newDeadline({ id: 'a', label: 'a', day: '2026-12-10', time: '10:00' })
    const b = newDeadline({ id: 'b', label: 'b', day: '2026-12-10', time: '10:00', kind: 'hard' })
    const gone = newDeadline({ id: 'c', label: 'c', day: '2026-11-01' })
    expect(bindingDeadline([a, b, gone], '2026-12-01T00:00:00Z', zone)?.id).toBe('b')
    expect(bindingDeadline([gone], '2026-12-01T00:00:00Z', zone)).toBeNull()
  })
})

describe('plan-days', () => {
  it('adds across month, year and leap boundaries', () => {
    expect(planDayAdd('2026-12-31', 1)).toBe('2027-01-01')
    expect(planDayAdd('2028-02-28', 1)).toBe('2028-02-29')
    expect(planDayAdd('2026-03-29', -1)).toBe('2026-03-28')
    expect(planDayDiff('2026-03-01', '2026-04-01')).toBe(31)
    expect(planDayRange('2026-12-30', '2027-01-02')).toHaveLength(4)
    expect(planDayRange('2026-12-02', '2026-12-01')).toEqual([])
  })
  it('knows weekdays and week starts', () => {
    expect(planDayWeekday('2026-12-02')).toBe(3)
    expect(planWeekStart('2026-12-02', 1)).toBe('2026-11-30')
    expect(planWeekStart('2026-12-02', 3)).toBe('2026-12-02')
    expect(() => planWeekStart('2026-12-02', 7)).toThrow()
  })
  it('rejects fake days', () => {
    expect(isPlanDay('2026-02-30')).toBe(false)
    expect(isPlanDay('2026-2-3')).toBe(false)
    expect(isPlanDay(20261202)).toBe(false)
    expect(() => planDayAdd('bad', 1)).toThrow()
  })
})
