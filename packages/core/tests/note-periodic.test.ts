import { describe, expect, it } from 'vitest'
import { createPage, trashPage, type Page, type PageMap } from '../src/pages/index'
import {
  PERIODIC_KINDS,
  PERIODIC_TEMPLATE_ROLES,
  WEEK_STARTS,
  daysInMonth,
  daysOfPeriod,
  enclosingPeriodKey,
  findPeriodicPage,
  findPeriodicTemplate,
  isLeapYear,
  isPeriodicKind,
  isWeekStart,
  listPeriodicPages,
  monthsOfPeriod,
  parsePeriodKey,
  periodKeyFor,
  periodNeighbours,
  periodOf,
  periodProperties,
  periodRangeFor,
  periodTitle,
  requirePeriodKey,
  shiftDate,
  shiftPeriod,
  weekStartOf,
  weekdayIndex,
  weeksInYear,
} from '../src/note-system/periodic'

describe('date helpers', () => {
  it('shifts across months, years and leap days', () => {
    expect(shiftDate('2026-11-30', 1)).toBe('2026-12-01')
    expect(shiftDate('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftDate('2024-02-28', 1)).toBe('2024-02-29')
    expect(shiftDate('2026-03-01', -1)).toBe('2026-02-28')
    expect(shiftDate('2026-01-01', -1)).toBe('2025-12-31')
  })
  it('refuses a date that is not real', () => {
    expect(() => shiftDate('2026-02-30', 1)).toThrow()
  })
  it('knows weekdays, leap years and month lengths', () => {
    expect(weekdayIndex('2026-11-30')).toBe(1)
    expect(weekdayIndex('2026-11-29')).toBe(0)
    expect(isLeapYear(2000)).toBe(true)
    expect(isLeapYear(1900)).toBe(false)
    expect(isLeapYear(2024)).toBe(true)
    expect(daysInMonth(2024, 2)).toBe(29)
    expect(daysInMonth(2026, 2)).toBe(28)
    expect(daysInMonth(2026, 12)).toBe(31)
  })
  it('finds the start of a week for each convention', () => {
    expect(weekStartOf('2026-11-29')).toBe('2026-11-23')
    expect(weekStartOf('2026-11-29', 'sunday')).toBe('2026-11-29')
    expect(weekStartOf('2026-11-29', 'saturday')).toBe('2026-11-28')
    expect(weekStartOf('2026-11-30', 'monday')).toBe('2026-11-30')
  })
  it('validates kinds and week starts', () => {
    for (const k of PERIODIC_KINDS) expect(isPeriodicKind(k)).toBe(true)
    expect(isPeriodicKind('daily')).toBe(false)
    for (const w of WEEK_STARTS) expect(isWeekStart(w)).toBe(true)
    expect(isWeekStart('friday')).toBe(false)
  })
})

describe('ISO weeks', () => {
  it('names well known dates', () => {
    expect(periodKeyFor('weekly', '2026-11-30')).toBe('2026-W49')
    expect(periodKeyFor('weekly', '2026-01-01')).toBe('2026-W01')
    expect(periodKeyFor('weekly', '2025-12-29')).toBe('2026-W01')
    expect(periodKeyFor('weekly', '2021-01-03')).toBe('2020-W53')
    expect(periodKeyFor('weekly', '2024-12-30')).toBe('2025-W01')
    expect(periodKeyFor('weekly', '2027-01-03')).toBe('2026-W53')
  })
  it('counts 52 or 53 weeks per year', () => {
    expect(weeksInYear(2026)).toBe(53)
    expect(weeksInYear(2025)).toBe(52)
    expect(weeksInYear(2020)).toBe(53)
    expect(weeksInYear(2024)).toBe(52)
  })
  it('parses a key into Monday to Sunday', () => {
    expect(parsePeriodKey('weekly', '2026-W49')).toEqual({
      kind: 'weekly',
      key: '2026-W49',
      start: '2026-11-30',
      end: '2026-12-06',
    })
    expect(parsePeriodKey('weekly', '2026-W01')!.start).toBe('2025-12-29')
    expect(parsePeriodKey('weekly', '2020-W53')!.end).toBe('2021-01-03')
  })
  it('rejects week numbers that do not exist', () => {
    expect(parsePeriodKey('weekly', '2025-W53')).toBeNull()
    expect(parsePeriodKey('weekly', '2026-W00')).toBeNull()
    expect(parsePeriodKey('weekly', '2026-W54')).toBeNull()
    expect(parsePeriodKey('weekly', '2026-49')).toBeNull()
  })
  it('round trips every day for every week start', () => {
    for (const ws of WEEK_STARTS) {
      let d = '2019-12-20'
      for (let i = 0; i < 1500; i++) {
        const key = periodKeyFor('weekly', d, ws)
        const r = parsePeriodKey('weekly', key, ws)
        expect(r, `${ws} ${d} ${key}`).not.toBeNull()
        expect(r!.start <= d && d <= r!.end, `${ws} ${d} in ${key}`).toBe(true)
        expect(weekdayIndex(r!.start)).toBe(ws === 'monday' ? 1 : ws === 'sunday' ? 0 : 6)
        d = shiftDate(d, 1)
      }
    }
  })
  it('gives consecutive weeks consecutive numbers', () => {
    for (const ws of WEEK_STARTS) {
      let key = periodKeyFor('weekly', '2025-06-01', ws)
      for (let i = 0; i < 120; i++) {
        const next = shiftPeriod('weekly', key, 1, ws)
        const a = parsePeriodKey('weekly', key, ws)!
        const b = parsePeriodKey('weekly', next, ws)!
        expect(shiftDate(a.end, 1)).toBe(b.start)
        key = next
      }
    }
  })
})

describe('months, quarters and years', () => {
  it('names and ranges them', () => {
    expect(periodKeyFor('monthly', '2026-11-30')).toBe('2026-11')
    expect(periodKeyFor('quarterly', '2026-11-30')).toBe('2026-Q4')
    expect(periodKeyFor('quarterly', '2026-03-31')).toBe('2026-Q1')
    expect(periodKeyFor('quarterly', '2026-04-01')).toBe('2026-Q2')
    expect(periodKeyFor('yearly', '2026-11-30')).toBe('2026')
    expect(parsePeriodKey('monthly', '2024-02')).toMatchObject({
      start: '2024-02-01',
      end: '2024-02-29',
    })
    expect(parsePeriodKey('quarterly', '2026-Q3')).toMatchObject({
      start: '2026-07-01',
      end: '2026-09-30',
    })
    expect(parsePeriodKey('yearly', '2026')).toMatchObject({
      start: '2026-01-01',
      end: '2026-12-31',
    })
  })
  it('rejects malformed keys', () => {
    expect(parsePeriodKey('monthly', '2026-13')).toBeNull()
    expect(parsePeriodKey('monthly', '2026-00')).toBeNull()
    expect(parsePeriodKey('quarterly', '2026-Q5')).toBeNull()
    expect(parsePeriodKey('yearly', '26')).toBeNull()
    expect(parsePeriodKey('yearly', 2026 as unknown as string)).toBeNull()
    expect(() => requirePeriodKey('yearly', 'abc')).toThrow()
  })
  it('range for a date matches its key', () => {
    expect(periodRangeFor('monthly', '2026-02-10')).toMatchObject({
      start: '2026-02-01',
      end: '2026-02-28',
    })
  })
})

describe('shifting', () => {
  it('moves across year ends', () => {
    expect(shiftPeriod('monthly', '2026-12', 1)).toBe('2027-01')
    expect(shiftPeriod('monthly', '2026-01', -1)).toBe('2025-12')
    expect(shiftPeriod('monthly', '2026-11', 14)).toBe('2028-01')
    expect(shiftPeriod('quarterly', '2026-Q4', 1)).toBe('2027-Q1')
    expect(shiftPeriod('quarterly', '2026-Q1', -1)).toBe('2025-Q4')
    expect(shiftPeriod('quarterly', '2026-Q2', -5)).toBe('2025-Q1')
    expect(shiftPeriod('yearly', '2026', -1)).toBe('2025')
    expect(shiftPeriod('weekly', '2026-W53', 1)).toBe('2027-W01')
    expect(shiftPeriod('weekly', '2026-W01', -1)).toBe('2025-W52')
    expect(shiftPeriod('monthly', '2026-11', 0)).toBe('2026-11')
    expect(shiftPeriod('monthly', '2026-11', 1.9)).toBe('2026-12')
  })
  it('gives neighbours and parents', () => {
    expect(periodNeighbours('weekly', '2026-W49')).toEqual({
      previous: '2026-W48',
      next: '2026-W50',
    })
    expect(enclosingPeriodKey('monthly', '2026-11')).toEqual({ kind: 'quarterly', key: '2026-Q4' })
    expect(enclosingPeriodKey('quarterly', '2026-Q4')).toEqual({ kind: 'yearly', key: '2026' })
    expect(enclosingPeriodKey('weekly', '2026-W49')).toBeNull()
    expect(enclosingPeriodKey('yearly', '2026')).toBeNull()
  })
  it('lists days and months of a period', () => {
    expect(daysOfPeriod(parsePeriodKey('weekly', '2026-W49')!)).toHaveLength(7)
    expect(daysOfPeriod(parsePeriodKey('yearly', '2024')!)).toHaveLength(366)
    expect(daysOfPeriod(parsePeriodKey('yearly', '2026')!)).toHaveLength(365)
    expect(monthsOfPeriod(parsePeriodKey('quarterly', '2026-Q4')!)).toEqual([
      '2026-10',
      '2026-11',
      '2026-12',
    ])
    expect(monthsOfPeriod(parsePeriodKey('yearly', '2026')!)).toHaveLength(12)
  })
  it('titles a period by its key', () => {
    expect(periodTitle('quarterly', '2026-Q4')).toBe('2026-Q4')
    expect(() => periodTitle('quarterly', 'nope')).toThrow()
  })
})

describe('pages', () => {
  const WS = '01HZZZZZZZZZZZZZZZZZZZZZZZ'
  let counter = 0
  const mk = (map: PageMap, kind: 'doc' | 'template', properties: Record<string, unknown>) => {
    counter += 1
    const id = '01HZZZZZZZZZZZZZZZZZZZZZ' + String(counter).padStart(2, '0')
    return createPage(map, { workspaceId: WS, id, title: 't' + counter, kind, properties }).pages
  }
  const props = (kind: 'weekly' | 'monthly', key: string) => periodProperties(kind, key)

  it('writes the identity properties', () => {
    expect(periodProperties('weekly', '2026-W49')).toEqual({
      period: 'weekly',
      periodKey: '2026-W49',
      periodStart: '2026-11-30',
      periodEnd: '2026-12-06',
    })
    expect(() => periodProperties('weekly', 'bad')).toThrow()
  })
  it('reads the identity back and ignores other pages', () => {
    let map: PageMap = new Map()
    map = mk(map, 'doc', props('monthly', '2026-11'))
    map = mk(map, 'doc', { period: 'monthly' })
    map = mk(map, 'template', props('monthly', '2026-10'))
    const ids = [...map.values()].map((p) => periodOf(p))
    expect(ids).toEqual([{ kind: 'monthly', key: '2026-11' }, null, null])
  })
  it('finds a live page, else the latest trashed one', () => {
    let map: PageMap = new Map()
    map = mk(map, 'doc', props('weekly', '2026-W49'))
    const first = [...map.values()][0]
    expect(findPeriodicPage(map.values(), WS, 'weekly', '2026-W49')?.id).toBe(first.id)
    expect(findPeriodicPage(map.values(), WS, 'weekly', '2026-W50')).toBeNull()
    expect(findPeriodicPage(map.values(), WS, 'monthly', '2026-W49')).toBeNull()
    expect(findPeriodicPage(map.values(), 'other', 'weekly', '2026-W49')).toBeNull()
    const trashed = trashPage(map, first.id, WS).pages
    expect(findPeriodicPage(trashed.values(), WS, 'weekly', '2026-W49')?.deletedAt).not.toBeNull()
  })
  it('finds the template by role', () => {
    let map: PageMap = new Map()
    map = mk(map, 'template', { role: PERIODIC_TEMPLATE_ROLES.weekly })
    map = mk(map, 'template', { role: PERIODIC_TEMPLATE_ROLES.monthly })
    expect(findPeriodicTemplate(map.values(), WS, 'weekly')?.properties.role).toBe(
      'weekly-template',
    )
    expect(findPeriodicTemplate(map.values(), WS, 'yearly')).toBeNull()
  })
  it('lists newest first and respects the limit', () => {
    let map: PageMap = new Map()
    for (const k of ['2026-09', '2026-11', '2026-10']) map = mk(map, 'doc', props('monthly', k))
    const list = listPeriodicPages(map.values() as Iterable<Page>, WS, 'monthly')
    expect(list.map((p) => p.properties.periodKey)).toEqual(['2026-11', '2026-10', '2026-09'])
    expect(listPeriodicPages(map.values(), WS, 'monthly', 1)).toHaveLength(1)
    expect(listPeriodicPages(map.values(), WS, 'monthly', -3)).toHaveLength(0)
    expect(listPeriodicPages(map.values(), WS, 'weekly')).toHaveLength(0)
  })
})
