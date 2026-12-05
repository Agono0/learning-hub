import { describe, expect, it } from 'vitest'
import { completeOccurrence, initialDueDay, type OccurrenceState } from '../src/tasks/occurrence'
import {
  createRepeatCfg,
  nextDueAfter,
  projectOccurrences,
  type RepeatCfg,
} from '../src/tasks/repeat'

const cfg = (over: Partial<RepeatCfg> = {}): RepeatCfg =>
  createRepeatCfg({
    title: null,
    cycle: 'd',
    interval: 7,
    startDate: '2026-11-02',
    endDate: null,
    skipDates: [],
    reAnchor: 'scheduled',
    ...over,
  })

const open = (dueDay: string): OccurrenceState => ({
  dueDay,
  completedOn: null,
  completedDueDay: null,
})

describe('PLN-101 rule 1: scheduled keeps the calendar rhythm', () => {
  it('a late completion does not move the next date', () => {
    // Due Mon 2 Nov weekly, finished 5 days late on Sat 7 Nov: next is still Mon 9 Nov.
    expect(nextDueAfter(cfg(), '2026-11-02', '2026-11-07')).toBe('2026-11-09')
  })
})

describe('rule 2: completion moves the next date from the completion day', () => {
  it('counts the interval from when it was done', () => {
    expect(nextDueAfter(cfg({ reAnchor: 'completion' }), '2026-11-02', '2026-11-07')).toBe(
      '2026-11-14',
    )
  })
  it('an early completion pulls the next date earlier', () => {
    expect(nextDueAfter(cfg({ reAnchor: 'completion' }), '2026-11-09', '2026-11-05')).toBe(
      '2026-11-12',
    )
  })
})

describe('rule 3: postponed anchors from the postpone day', () => {
  it('uses the interaction day', () => {
    expect(nextDueAfter(cfg({ reAnchor: 'postponed' }), '2026-11-02', '2026-11-04')).toBe(
      '2026-11-11',
    )
  })
  it('with no interaction it falls back to the schedule', () => {
    expect(nextDueAfter(cfg({ reAnchor: 'postponed' }), '2026-11-02', null)).toBe('2026-11-09')
  })
})

describe('rule 4: month-end clamping in all three modes', () => {
  for (const reAnchor of ['scheduled', 'completion', 'postponed'] as const) {
    it(`${reAnchor}: Jan 31 + 1 month lands on Feb 28`, () => {
      const c = cfg({ cycle: 'm', interval: 1, startDate: '2027-01-31', reAnchor })
      expect(nextDueAfter(c, '2027-01-31', '2027-01-31')).toBe('2027-02-28')
    })
  }
  it('a leap day yearly repeat clamps to Feb 28 in a common year', () => {
    const c = cfg({ cycle: 'y', interval: 1, startDate: '2028-02-29' })
    expect(nextDueAfter(c, '2028-02-29', null)).toBe('2029-02-28')
  })
  it('leap year February keeps the 29th', () => {
    const c = cfg({ cycle: 'm', interval: 1, startDate: '2028-01-31' })
    expect(nextDueAfter(c, '2028-01-31', null)).toBe('2028-02-29')
  })
})

describe('rule 5: a skip date rolls forward to the next non-skipped day', () => {
  it('rolls over one skipped day', () => {
    const c = cfg({ skipDates: ['2026-11-09'] })
    expect(nextDueAfter(c, '2026-11-02', null)).toBe('2026-11-10')
  })
  it('rolls over a run of skipped days', () => {
    const c = cfg({ skipDates: ['2026-11-09', '2026-11-10', '2026-11-11'] })
    expect(nextDueAfter(c, '2026-11-02', null)).toBe('2026-11-12')
  })
  it('a roll that passes the end date ends the repeat', () => {
    const c = cfg({ skipDates: ['2026-11-09'], endDate: '2026-11-09' })
    expect(nextDueAfter(c, '2026-11-02', null)).toBeNull()
  })
  it('projection honours skips and the end date together', () => {
    const c = cfg({ skipDates: ['2026-11-16'], endDate: '2026-11-30' })
    expect(projectOccurrences(c, '2026-11-02', 10)).toEqual([
      '2026-11-09',
      '2026-11-17',
      '2026-11-24',
    ])
  })
})

describe('rule 6: a recurring task always has a date', () => {
  it('starts today unless a start date is given', () => {
    expect(initialDueDay(null, '2026-11-30')).toBe('2026-11-30')
    expect(initialDueDay(undefined, '2026-11-30')).toBe('2026-11-30')
    expect(initialDueDay('2026-12-05', '2026-11-30')).toBe('2026-12-05')
  })
  it('ignores a malformed start date', () => {
    expect(initialDueDay('soon', '2026-11-30')).toBe('2026-11-30')
  })
})

describe('rule 7: completing the same occurrence twice on one day is idempotent', () => {
  it('the second completion changes nothing and creates no second occurrence', () => {
    const c = cfg({ reAnchor: 'completion' })
    const first = completeOccurrence(c, open('2026-11-02'), '2026-11-03')
    expect(first.kind).toBe('advanced')
    if (first.kind !== 'advanced') return
    expect(first.next).toBe('2026-11-10')
    const second = completeOccurrence(c, first.state, '2026-11-03')
    expect(second.kind).toBe('duplicate')
    expect(second.state).toEqual(first.state)
  })
  it('a retry of the same completion from the pre-completion state matches the first result', () => {
    const c = cfg()
    const a = completeOccurrence(c, open('2026-11-02'), '2026-11-02')
    const b = completeOccurrence(c, open('2026-11-02'), '2026-11-02')
    expect(a).toEqual(b)
  })
  it('a completion on a later day advances again', () => {
    const c = cfg()
    const first = completeOccurrence(c, open('2026-11-02'), '2026-11-02')
    if (first.kind !== 'advanced') throw new Error('expected advance')
    const next = completeOccurrence(c, first.state, '2026-11-09')
    expect(next.kind).toBe('advanced')
    if (next.kind === 'advanced') expect(next.next).toBe('2026-11-16')
  })
  it('the last occurrence ends the repeat, and ending is also idempotent', () => {
    const c = cfg({ endDate: '2026-11-09' })
    const first = completeOccurrence(c, open('2026-11-09'), '2026-11-09')
    expect(first.kind).toBe('ended')
    expect(completeOccurrence(c, first.state, '2026-11-09').kind).toBe('duplicate')
  })
})
