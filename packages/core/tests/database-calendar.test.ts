import { expect, it } from 'vitest'
import { createDatabase, addProperty, addRow } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import {
  queryCalendar,
  calendarGrid,
  calendarToday,
  moveCalendarDate,
  resizeCalendarDate,
} from '../src/databases/calendar'
function fixture() {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Calendar',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  state = addProperty(state, { id: newBlockId(), name: 'Date', type: 'date' })
  const p = state.properties[1].id
  for (const [title, value] of [
    ['Span', { start: '2026-11-28', end: '2026-12-03', hasTime: false }],
    ['Timed', { start: '2026-11-30T23:30:00Z', hasTime: true }],
    ['Undated', null],
  ] as const)
    state = addRow(
      state,
      { id: newBlockId(), pageId: newBlockId(), title, values: { [p]: value } },
      1,
    )
  const view = {
    ...state.views[0],
    layout: 'calendar' as const,
    config: { ...state.views[0].config, calendar: { datePropertyId: p, mode: 'month' as const } },
  }
  return { state: { ...state, views: [view] }, view, p }
}
it('places civil ranges and viewer-zone timed events, counts filtered undated rows separately', () => {
  const { state, view } = fixture()
  const result = queryCalendar(state, view, {
    from: '2026-12-01',
    until: '2026-12-04',
    timeZone: 'Africa/Cairo',
  })
  expect(result.events.map((e) => e.row.title)).toEqual(['Span', 'Timed'])
  expect(result.events[1].startDay).toBe('2026-12-01')
  expect(result.undatedTotal).toBe(1)
  const filtered = structuredClone(view)
  filtered.config.filter = {
    op: 'and',
    items: [{ propertyId: state.properties[0].id, operator: 'contains', value: 'Timed' }],
  }
  expect(
    queryCalendar(state, filtered, {
      from: '2026-12-01',
      until: '2026-12-04',
      timeZone: 'Africa/Cairo',
    }).undatedTotal,
  ).toBe(0)
  expect(() =>
    queryCalendar(state, view, { from: '2026-11-01', until: '2027-04-01', timeZone: 'UTC' }),
  ).toThrow('62')
})
it('grid week starts and today use explicit clocks and zones', () => {
  expect(calendarGrid('2026-11-15', 6)[0]).toBe('2026-10-31')
  expect(calendarGrid('2026-11-15', 0)[0]).toBe('2026-11-01')
  expect(calendarGrid('2026-11-15', 1)[0]).toBe('2026-10-26')
  const now = Date.parse('2026-11-30T23:30:00Z')
  expect(calendarToday('Africa/Cairo', now)).toBe('2026-12-01')
  expect(calendarToday('America/New_York', now)).toBe('2026-11-30')
})
it('moves civil ranges and timed wall clocks across DST, refuses gaps/folds and invalid resize', () => {
  expect(
    moveCalendarDate(
      { start: '2026-11-28', end: '2026-12-02', hasTime: false },
      '2026-12-01',
      'UTC',
    ),
  ).toEqual({ start: '2026-12-01', end: '2026-12-05', hasTime: false })
  const timed = { start: '2026-03-07T14:30:00Z', end: '2026-03-07T16:30:00Z', hasTime: true }
  expect(moveCalendarDate(timed, '2026-03-08', 'America/New_York').start).toBe(
    '2026-03-08T13:30:00.000Z',
  )
  expect(() =>
    moveCalendarDate(
      { start: '2026-03-07T07:30:00Z', hasTime: true },
      '2026-03-08',
      'America/New_York',
    ),
  ).toThrow('missing or repeated')
  expect(() =>
    moveCalendarDate(
      { start: '2026-10-31T05:30:00Z', hasTime: true },
      '2026-11-01',
      'America/New_York',
    ),
  ).toThrow('missing or repeated')
  expect(
    resizeCalendarDate({ start: '2026-11-28', hasTime: false }, 'end', '2026-12-01', 'UTC').end,
  ).toBe('2026-12-01')
  expect(() =>
    resizeCalendarDate({ start: '2026-11-28', hasTime: false }, 'end', '2026-11-01', 'UTC'),
  ).toThrow('before')
})
it('caps output with an honest total and refuses missing date setup', () => {
  const { state, view, p } = fixture()
  const many = {
    ...state,
    rows: Array.from({ length: 1002 }, (_, i) => ({
      ...state.rows[0],
      id: newBlockId(),
      title: String(i),
      values: { [p]: { start: '2026-12-01', hasTime: false } },
    })),
  }
  const result = queryCalendar(many, view, {
    from: '2026-12-01',
    until: '2026-12-02',
    timeZone: 'UTC',
  })
  expect(result.total).toBe(1002)
  expect(result.events).toHaveLength(1000)
  expect(result.truncated).toBe(true)
  expect(() =>
    queryCalendar(
      state,
      { ...view, config: { ...view.config, calendar: undefined } },
      { from: '2026-12-01', until: '2026-12-02', timeZone: 'UTC' },
    ),
  ).toThrow('Choose a date property')
})

it('orders same-day all-day rows before timed rows with locale-aware title ties', () => {
  const { state, view, p } = fixture()
  const values = [
    ['Z timed', { start: '2026-12-01T09:00:00Z', hasTime: true }],
    ['Z all-day', { start: '2026-12-01', hasTime: false }],
    ['A all-day', { start: '2026-12-01', hasTime: false }],
    ['A timed', { start: '2026-12-01T09:00:00Z', hasTime: true }],
  ] as const
  const rows = values.map(([title, value]) => ({
    ...state.rows[0],
    id: newBlockId(),
    title,
    values: { [p]: value },
  }))
  expect(
    queryCalendar({ ...state, rows }, view, {
      from: '2026-12-01',
      until: '2026-12-02',
      timeZone: 'UTC',
    }).events.map((e) => e.row.title),
  ).toEqual(['A all-day', 'Z all-day', 'A timed', 'Z timed'])
})

it('search applies to dated and undated rows and invalid civil days/zones refuse before results', () => {
  const { state, view } = fixture()
  const window = { from: '2026-12-01', until: '2026-12-04', timeZone: 'UTC' }
  const result = queryCalendar(state, view, { ...window, search: 'Undated' })
  expect(result.total).toBe(0)
  expect(result.undatedTotal).toBe(1)
  expect(() => queryCalendar(state, view, { ...window, from: '2026-02-30' })).toThrow(
    'valid calendar day',
  )
  expect(() => queryCalendar(state, view, { ...window, timeZone: 'invalid/zone' })).toThrow(
    'valid IANA',
  )
  expect(() => queryCalendar(state, view, { ...window, until: window.from })).toThrow('1 to 62')
})
it('resize preserves the untouched edge, timezone metadata and viewer wall clock', () => {
  const date = {
    start: '2026-03-07T14:30:00Z',
    end: '2026-03-07T16:30:00Z',
    hasTime: true,
    tz: 'America/New_York',
  }
  const resized = resizeCalendarDate(date, 'end', '2026-03-08', 'America/New_York')
  expect(resized.start).toBe(date.start)
  expect(resized.end).toBe('2026-03-08T15:30:00.000Z')
  expect(resized.tz).toBe(date.tz)
})
