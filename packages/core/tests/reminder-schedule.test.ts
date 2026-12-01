import { describe, expect, it } from 'vitest'
import {
  acknowledgeGroup,
  clampsShortMonths,
  fireDays,
  fireInstant,
  offsetMinutes,
  onAnchorChange,
  planMissed,
  previewFires,
  relativeFireInstant,
  targetOutcome,
  validateRule,
  weekdayShortcut,
  type ReminderRule,
} from '../src/reminders/schedule'

const never = { kind: 'never' } as const

describe('recurrence (RMD-002)', () => {
  it('daily every day and every N counts from the first fire', () => {
    const daily: ReminderRule = {
      start: '2026-12-01',
      recurrence: { kind: 'daily', every: 1 },
      end: never,
    }
    expect(fireDays(daily, 3)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03'])
    const every3: ReminderRule = {
      start: '2026-12-01',
      recurrence: { kind: 'daily', every: 3 },
      end: never,
    }
    expect(fireDays(every3, 3)).toEqual(['2026-12-01', '2026-12-04', '2026-12-07'])
  })

  it('weekly on chosen days; 2026-12-01 is a Tuesday', () => {
    const rule: ReminderRule = {
      start: '2026-12-01',
      recurrence: { kind: 'weekly', every: 1, days: [2, 4] },
      end: never,
    }
    expect(fireDays(rule, 4)).toEqual(['2026-12-01', '2026-12-03', '2026-12-08', '2026-12-10'])
  })

  it('weekly starts at the next matching day when the start day is not chosen', () => {
    const rule: ReminderRule = {
      start: '2026-12-01',
      recurrence: { kind: 'weekly', every: 1, days: [5] },
      end: never,
    }
    expect(fireDays(rule, 2)).toEqual(['2026-12-04', '2026-12-11'])
  })

  it('every 2 weeks skips the odd weeks, counted from the start week', () => {
    const rule: ReminderRule = {
      start: '2026-12-01',
      recurrence: { kind: 'weekly', every: 2, days: [2, 4] },
      end: never,
    }
    expect(fireDays(rule, 4)).toEqual(['2026-12-01', '2026-12-03', '2026-12-15', '2026-12-17'])
  })

  it('the week-start setting moves which week a day belongs to', () => {
    // Sunday 2026-12-06 is in the same week as Tuesday 12-01 for a Sunday week start only.
    const days = [2, 0]
    const sun: ReminderRule = {
      start: '2026-12-01',
      recurrence: { kind: 'weekly', every: 2, days },
      end: never,
      weekStart: 0,
    }
    const mon: ReminderRule = {
      start: '2026-12-01',
      recurrence: { kind: 'weekly', every: 2, days },
      end: never,
      weekStart: 1,
    }
    expect(fireDays(sun, 2)).toEqual(['2026-12-01', '2026-12-13'])
    expect(fireDays(mon, 2)).toEqual(['2026-12-01', '2026-12-06'])
  })

  it('monthly by date clamps to the last day of short months and says so', () => {
    const rule: ReminderRule = {
      start: '2026-01-31',
      recurrence: { kind: 'monthly-date', every: 1, day: 31 },
      end: never,
    }
    expect(fireDays(rule, 4)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30'])
    expect(clampsShortMonths(rule)).toBe(true)
    expect(
      clampsShortMonths({ ...rule, recurrence: { kind: 'monthly-date', every: 1, day: 28 } }),
    ).toBe(false)
  })

  it('a leap year February keeps the 29th', () => {
    const rule: ReminderRule = {
      start: '2028-01-29',
      recurrence: { kind: 'monthly-date', every: 1, day: 29 },
      end: never,
    }
    expect(fireDays(rule, 2)).toEqual(['2028-01-29', '2028-02-29'])
  })

  it('monthly by weekday position, including the last', () => {
    const second: ReminderRule = {
      start: '2026-12-01',
      recurrence: { kind: 'monthly-weekday', every: 1, nth: 2, weekday: 2 },
      end: never,
    }
    expect(fireDays(second, 3)).toEqual(['2026-12-08', '2027-01-12', '2027-02-09'])
    const last: ReminderRule = {
      start: '2026-12-01',
      recurrence: { kind: 'monthly-weekday', every: 1, nth: -1, weekday: 5 },
      end: never,
    }
    expect(fireDays(last, 3)).toEqual(['2026-12-25', '2027-01-29', '2027-02-26'])
  })

  it('every 2 months counts from the first fire month', () => {
    const rule: ReminderRule = {
      start: '2026-12-10',
      recurrence: { kind: 'monthly-date', every: 2, day: 10 },
      end: never,
    }
    expect(fireDays(rule, 3)).toEqual(['2026-12-10', '2027-02-10', '2027-04-10'])
  })

  it('ends after a date, after N fires or never', () => {
    const base = { start: '2026-12-01', recurrence: { kind: 'daily', every: 1 } } as const
    expect(fireDays({ ...base, end: { kind: 'until', day: '2026-12-03' } }, 10)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ])
    expect(fireDays({ ...base, end: { kind: 'count', count: 2 } }, 10)).toEqual([
      '2026-12-01',
      '2026-12-02',
    ])
    expect(fireDays({ ...base, end: never }, 5)).toHaveLength(5)
  })

  it('the preview is the first three fires from the same evaluator', () => {
    const rule: ReminderRule = {
      start: '2026-12-01',
      recurrence: { kind: 'weekly', every: 1, days: [2] },
      end: never,
    }
    expect(previewFires(rule)).toEqual(fireDays(rule, 3))
  })

  it('rejects invalid rules and returns no fires', () => {
    const bad: ReminderRule[] = [
      { start: '2026-12-01', recurrence: { kind: 'daily', every: 0 }, end: never },
      { start: '2026-12-01', recurrence: { kind: 'weekly', every: 1, days: [] }, end: never },
      { start: '2026-12-01', recurrence: { kind: 'weekly', every: 1, days: [7] }, end: never },
      { start: '2026-12-01', recurrence: { kind: 'monthly-date', every: 1, day: 32 }, end: never },
      {
        start: '2026-12-01',
        recurrence: { kind: 'daily', every: 1 },
        end: { kind: 'count', count: 0 },
      },
      {
        start: '2026-12-01',
        recurrence: { kind: 'daily', every: 1 },
        end: { kind: 'until', day: '2026-11-01' },
      },
    ]
    for (const rule of bad) {
      expect(validateRule(rule)).not.toBeNull()
      expect(fireDays(rule, 3)).toEqual([])
    }
    expect(
      validateRule({ start: '2026-12-01', recurrence: { kind: 'daily', every: 1 }, end: never }),
    ).toBeNull()
  })

  it('weekday and weekend shortcuts follow the weekend setting and week start', () => {
    expect(weekdayShortcut('weekdays', [5, 6])).toEqual([0, 1, 2, 3, 4])
    expect(weekdayShortcut('weekend', [5, 6])).toEqual([5, 6])
    expect(weekdayShortcut('weekdays', [5, 6], 6)).toEqual([0, 1, 2, 3, 4])
    expect(weekdayShortcut('weekdays', [0, 6], 1)).toEqual([1, 2, 3, 4, 5])
  })
})

describe('zone modes (RMD-001)', () => {
  it('a fixed zone fires at its own wall time wherever the device is', () => {
    const fixed = { kind: 'fixed', zone: 'Africa/Cairo' } as const
    const fromCairo = fireInstant('2026-12-01', '09:00', fixed, 'Africa/Cairo')
    const fromNewYork = fireInstant('2026-12-01', '09:00', fixed, 'America/New_York')
    expect(fromCairo).toBe(fromNewYork)
    expect(new Date(fromCairo).toISOString()).toBe('2026-12-01T07:00:00.000Z')
  })

  it('follows-device keeps the wall time and moves the instant when the zone changes', () => {
    const device = { kind: 'device' } as const
    const cairo = fireInstant('2026-12-01', '09:00', device, 'Africa/Cairo')
    const ny = fireInstant('2026-12-01', '09:00', device, 'America/New_York')
    expect(cairo).not.toBe(ny)
    expect(new Date(ny).toISOString()).toBe('2026-12-01T14:00:00.000Z')
  })

  it('a deleted target clears with a note', () => {
    expect(targetOutcome({ exists: true })).toBe('fire')
    expect(targetOutcome({ exists: false })).toBe('clear-with-note')
  })
})

describe('date-relative reminders (RMD-003)', () => {
  const zone = 'Africa/Cairo'
  const noon = Date.parse('2026-12-10T10:00:00Z')

  it('stores offsets in minutes', () => {
    expect(offsetMinutes(30, 'minutes')).toBe(30)
    expect(offsetMinutes(2, 'hours')).toBe(120)
    expect(offsetMinutes(1, 'days')).toBe(1440)
    expect(offsetMinutes(0.5, 'hours')).toBe(30)
  })

  it('fires the offset before the date', () => {
    expect(relativeFireInstant({ kind: 'instant', ms: noon }, 60, zone, 6)).toBe(noon - 3_600_000)
  })

  it('a date with no time anchors to the day-start hour', () => {
    const at = relativeFireInstant({ kind: 'day', day: '2026-12-10' }, 0, zone, 6)
    expect(new Date(at).toISOString()).toBe('2026-12-10T04:00:00.000Z')
  })

  it('moving the date by two days moves the reminder by two days', () => {
    const now = Date.parse('2026-12-01T00:00:00Z')
    const a = onAnchorChange({ kind: 'instant', ms: noon }, 60, zone, 6, now, 'clear')
    const b = onAnchorChange(
      { kind: 'instant', ms: noon + 2 * 86_400_000 },
      60,
      zone,
      6,
      now,
      'clear',
    )
    expect(a.action === 'schedule' && b.action === 'schedule' && b.at - a.at).toBe(2 * 86_400_000)
  })

  it('deleting the date clears the reminder', () => {
    expect(onAnchorChange(null, 60, zone, 6, noon, 'fire-now')).toEqual({ action: 'clear' })
  })

  it('a time that lands in the past fires now with a note or clears, as the user chose', () => {
    const late = noon + 3 * 86_400_000
    expect(onAnchorChange({ kind: 'instant', ms: noon }, 60, zone, 6, late, 'fire-now')).toEqual({
      action: 'fire-now',
      note: 'moved',
    })
    expect(onAnchorChange({ kind: 'instant', ms: noon }, 60, zone, 6, late, 'clear')).toEqual({
      action: 'clear',
    })
  })
})

describe('missed reminders (RMD-005)', () => {
  const now = Date.parse('2026-12-01T12:00:00Z')
  const h = (n: number) => now - n * 3_600_000

  it('three missed reminders yield one group', () => {
    const plan = planMissed(
      [
        { id: 'a', dueAt: h(5), timeCritical: false },
        { id: 'b', dueAt: h(3), timeCritical: false },
        { id: 'c', dueAt: h(1), timeCritical: false },
      ],
      now,
    )
    expect(plan.individual).toEqual([])
    expect(plan.group.map((r) => r.id)).toEqual(['a', 'b', 'c'])
  })

  it('time-critical ones show alone and the rest group', () => {
    const plan = planMissed(
      [
        { id: 'a', dueAt: h(5), timeCritical: true },
        { id: 'b', dueAt: h(3), timeCritical: false },
      ],
      now,
    )
    expect(plan.individual.map((r) => r.id)).toEqual(['a'])
    expect(plan.group.map((r) => r.id)).toEqual(['b'])
  })

  it('drops anything older than 24 hours, still in the future or already acknowledged', () => {
    const plan = planMissed(
      [
        { id: 'old', dueAt: h(25), timeCritical: false },
        { id: 'edge', dueAt: h(24), timeCritical: false },
        { id: 'future', dueAt: now + 1000, timeCritical: false },
        { id: 'done', dueAt: h(2), timeCritical: false, acknowledged: true },
      ],
      now,
    )
    expect(plan.group.map((r) => r.id)).toEqual(['edge'])
  })

  it('dismissing the group acknowledges everything listed', () => {
    const plan = planMissed(
      [
        { id: 'a', dueAt: h(2), timeCritical: false },
        { id: 'b', dueAt: h(1), timeCritical: false },
      ],
      now,
    )
    expect(acknowledgeGroup(plan)).toEqual(['a', 'b'])
  })
})
