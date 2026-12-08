import { describe, expect, it } from 'vitest'
import {
  addProperty,
  addRow,
  createDatabase,
  dateGroupKey,
  dateGroupLabel,
  dateGroupRank,
  queryDatabase,
  loadViewConfig,
  weekStartDay,
  type DatabaseState,
  type DateGroupContext,
  type DateGroupMode,
  type DateValue,
} from '../src/databases/index'

// Golden tests for DBS-142 (date buckets). Every expectation is a boundary the entry states:
// week start on Monday, Sunday and Saturday, a zone change moving a row between day buckets, and
// the relative buckets evaluated against an injected clock.

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function ctx(overrides: Partial<DateGroupContext> = {}): DateGroupContext {
  return {
    timeZone: 'Africa/Cairo',
    weekStart: 'monday',
    now: Date.parse('2026-11-05T09:00:00Z'),
    ...overrides,
  }
}

function day(value: string) {
  return { start: value, hasTime: false }
}

function at(value: string) {
  return { start: value, hasTime: true }
}

function key(value: DateValue, mode: DateGroupMode, c = ctx()): string {
  return dateGroupKey(value, mode, c)
}

describe('date group buckets (DBS-142 rule 1)', () => {
  it('buckets day, month, quarter and year chronologically', () => {
    expect(key(day('2026-11-05'), 'day')).toBe('2026-11-05')
    expect(key(day('2026-11-05'), 'month')).toBe('2026-11')
    expect(key(day('2026-11-05'), 'quarter')).toBe('2026-Q4')
    expect(key(day('2026-11-05'), 'year')).toBe('2026')
  })

  it('puts the quarter boundaries on the first day of each quarter', () => {
    expect(key(day('2026-01-01'), 'quarter')).toBe('2026-Q1')
    expect(key(day('2026-03-31'), 'quarter')).toBe('2026-Q1')
    expect(key(day('2026-04-01'), 'quarter')).toBe('2026-Q2')
    expect(key(day('2026-12-31'), 'quarter')).toBe('2026-Q4')
  })

  it('orders keys as strings the same way it orders them as dates', () => {
    const days = ['2026-12-31', '2026-01-01', '2026-11-05', '2026-02-28']
    for (const mode of ['day', 'week', 'month', 'quarter', 'year'] as const) {
      const sorted = days.map((d) => key(day(d), mode)).sort()
      const chronological = [...days]
        .sort()
        .map((d) => key(day(d), mode))
        .filter((k, i, all) => all.indexOf(k) === i)
      expect(sorted.filter((k, i, all) => all.indexOf(k) === i)).toEqual(chronological)
    }
  })
})

describe('week buckets honour the week-start setting (CAL-003)', () => {
  it('starts the week on Monday, Sunday or Saturday', () => {
    expect(key(day('2026-11-05'), 'week', ctx({ weekStart: 'monday' }))).toBe('2026-11-02')
    expect(key(day('2026-11-05'), 'week', ctx({ weekStart: 'sunday' }))).toBe('2026-11-01')
    expect(key(day('2026-11-05'), 'week', ctx({ weekStart: 'saturday' }))).toBe('2026-10-31')
  })

  it('keeps a day that is itself the first day of the week in its own bucket', () => {
    expect(weekStartDay('2026-11-02', 'monday')).toBe('2026-11-02')
    expect(weekStartDay('2026-11-01', 'sunday')).toBe('2026-11-01')
    expect(weekStartDay('2026-10-31', 'saturday')).toBe('2026-10-31')
  })
})

describe('buckets resolve in the view time zone (CAL-004, DBS-142 rule 3)', () => {
  it('moves a value with a time between day buckets when the zone changes', () => {
    // 23:30 UTC is already the next day in Cairo.
    expect(key(at('2026-11-01T23:30:00Z'), 'day', ctx({ timeZone: 'Africa/Cairo' }))).toBe(
      '2026-11-02',
    )
    expect(key(at('2026-11-01T23:30:00Z'), 'day', ctx({ timeZone: 'UTC' }))).toBe('2026-11-01')
  })

  it('does not shift a bare calendar date', () => {
    expect(key(day('2026-11-01'), 'day', ctx({ timeZone: 'Pacific/Kiritimati' }))).toBe(
      '2026-11-01',
    )
    expect(key(day('2026-11-01'), 'day', ctx({ timeZone: 'Pacific/Niue' }))).toBe('2026-11-01')
  })

  it('buckets a range by its start date (rule 5)', () => {
    expect(key({ start: '2026-11-30', end: '2026-12-02', hasTime: false }, 'month')).toBe('2026-11')
  })
})

describe('relative buckets (rule 2)', () => {
  // The clock is 2026-11-05 09:00Z, which is 11:00 in Cairo on Thursday 2026-11-05. The week
  // starting Monday 2026-11-02 ends on Sunday 2026-11-08.
  it('splits overdue, today, tomorrow, this week and later', () => {
    expect(key(day('2026-11-04'), 'relative')).toBe('relative:overdue')
    expect(key(day('2026-11-05'), 'relative')).toBe('relative:today')
    expect(key(day('2026-11-06'), 'relative')).toBe('relative:tomorrow')
    expect(key(day('2026-11-08'), 'relative')).toBe('relative:this-week')
    expect(key(day('2026-11-09'), 'relative')).toBe('relative:later')
    expect(key(day('2026-12-31'), 'relative')).toBe('relative:later')
  })

  it('moves the week boundary with the week-start setting', () => {
    // With weeks starting Sunday, the week holding Thursday 2026-11-05 runs 2026-11-01 to
    // 2026-11-07: tomorrow is the 6th, the 7th is still this week, and the 8th is later.
    const sunday = ctx({ weekStart: 'sunday' })
    expect(key(day('2026-11-06'), 'relative', sunday)).toBe('relative:tomorrow')
    expect(key(day('2026-11-07'), 'relative', sunday)).toBe('relative:this-week')
    expect(key(day('2026-11-08'), 'relative', sunday)).toBe('relative:later')
    // With weeks starting Monday the same 8th closes the week instead of opening a new one.
    expect(key(day('2026-11-08'), 'relative', ctx({ weekStart: 'monday' }))).toBe(
      'relative:this-week',
    )
  })

  it('labels and ranks relative buckets in display order', () => {
    expect(dateGroupLabel('relative:today')).toBe('Today')
    expect(dateGroupLabel('2026-11')).toBe('2026-11')
    expect(dateGroupRank('relative:overdue')).toBeLessThan(dateGroupRank('relative:today'))
    expect(dateGroupRank('relative:later')).toBeGreaterThan(dateGroupRank('relative:this-week'))
    expect(dateGroupRank('2026-11')).toBe(0)
  })
})

describe('the query engine groups by the configured bucket', () => {
  function seed(): DatabaseState {
    let s = createDatabase({
      id: id(1),
      workspaceId: id(2),
      pageId: id(3),
      title: 'DB',
      titlePropertyId: id(4),
      viewId: id(5),
    })
    s = addProperty(s, { id: id(6), name: 'Due', type: 'date' })
    const rows: [number, string][] = [
      [10, '2026-11-05'],
      [11, '2026-09-30'],
      [12, '2026-11-20'],
    ]
    for (const [n, due] of rows)
      s = addRow(
        s,
        {
          id: id(n),
          pageId: id(n + 100),
          title: `Row ${n}`,
          values: { [id(6)]: { start: due, hasTime: false } },
        },
        n,
      )
    return s
  }

  function view(s: DatabaseState, mode?: DateGroupMode) {
    return {
      ...s.views[0],
      config: { ...s.views[0].config, groupBy: id(6), ...(mode ? { groupDateMode: mode } : {}) },
    }
  }

  it('groups by day by default and by month when the view says so', () => {
    const s = seed()
    expect(queryDatabase(s, view(s)).groups.map((g) => g.key)).toEqual([
      '2026-09-30',
      '2026-11-05',
      '2026-11-20',
    ])
    const monthly = queryDatabase(s, view(s, 'month'), { timeZone: 'Africa/Cairo' })
    expect(monthly.groups.map((g) => g.key)).toEqual(['2026-09', '2026-11'])
    expect(monthly.groups[1]!.label).toBe('2026-11')
    expect(monthly.groups[1]!.rowIds).toEqual([id(10), id(12)])
  })

  it('orders relative buckets by their display order, not alphabetically', () => {
    const s = seed()
    const q = queryDatabase(s, view(s, 'relative'), {
      timeZone: 'Africa/Cairo',
      now: Date.parse('2026-11-05T09:00:00Z'),
    })
    expect(q.groups.map((g) => g.key)).toEqual([
      'relative:overdue',
      'relative:today',
      'relative:later',
    ])
    expect(q.groups.map((g) => g.label)).toEqual(['Overdue', 'Today', 'Later'])
  })

  it('falls back to day buckets when the stored granularity is not one it knows', () => {
    const s = seed()
    const loaded = loadViewConfig(s, {
      ...view(s),
      config: { ...view(s).config, groupDateMode: 'fortnight' },
    })
    expect(loaded.config.groupDateMode).toBe('day')
  })
})
