import { expect, it } from 'vitest'
import { addProperty, addRow, createDatabase } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import {
  CALENDAR_LIMITS,
  addCalendarDays,
  checkCalendarZone,
  moveCalendarDate,
  queryCalendar,
} from '../src/databases/calendar'
import { DatabaseError } from '../src/databases/types'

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
  state = addRow(
    state,
    {
      id: newBlockId(),
      pageId: newBlockId(),
      title: 'Dated',
      values: { [p]: { start: '2026-12-01', hasTime: false } },
    },
    1,
  )
  const view = {
    ...state.views[0],
    layout: 'calendar' as const,
    config: { ...state.views[0].config, calendar: { datePropertyId: p, mode: 'month' as const } },
  }
  return { state: { ...state, views: [view] }, view, p }
}

function refusalCode(run: () => unknown): string {
  try {
    run()
  } catch (error) {
    if (error instanceof DatabaseError) return error.code
    throw error
  }
  return 'no error'
}

function datedRows(state: ReturnType<typeof fixture>['state'], p: string, count: number) {
  return {
    ...state,
    rows: Array.from({ length: count }, (_, i) => ({
      ...state.rows[0],
      id: newBlockId(),
      title: String(i),
      values: { [p]: { start: '2026-12-01', hasTime: false } },
    })),
  }
}

// Africa/Cairo is the viewer zone here on purpose: the wall clocks below are the ones the
// app's own users cross. Both transitions were confirmed against Intl before being written
// down: 2026-04-23T22:00Z jumps 23:00 to 01:00, and 2026-10-29T20:00Z and 21:00Z both read 23:00.
const GAP_DAY = '2026-04-24'
const FOLD_DAY = '2026-10-29'

it('refuses a wall clock that the spring-forward gap removes, instead of guessing an offset', () => {
  // 00:30 on 2026-04-24 does not exist in Cairo.
  expect(
    refusalCode(() =>
      moveCalendarDate({ start: '2026-04-10T22:30:00Z', hasTime: true }, GAP_DAY, 'Africa/Cairo'),
    ),
  ).toBe('ambiguous_time')
  // The same wall clock one day earlier is unambiguous, so the refusal is about the transition.
  expect(
    refusalCode(() =>
      moveCalendarDate(
        { start: '2026-04-10T22:30:00Z', hasTime: true },
        '2026-04-23',
        'Africa/Cairo',
      ),
    ),
  ).toBe('no error')
})

it('refuses a wall clock that the fall-back fold repeats, instead of picking a side', () => {
  // 23:30 on 2026-10-29 happens twice in Cairo.
  expect(
    refusalCode(() =>
      moveCalendarDate({ start: '2026-10-20T20:30:00Z', hasTime: true }, FOLD_DAY, 'Africa/Cairo'),
    ),
  ).toBe('ambiguous_time')
  expect(
    refusalCode(() =>
      moveCalendarDate(
        { start: '2026-10-20T20:30:00Z', hasTime: true },
        '2026-10-28',
        'Africa/Cairo',
      ),
    ),
  ).toBe('no error')
})

it('accepts IANA zones and refuses names that only look like one', () => {
  for (const zone of ['Africa/Cairo', 'UTC', 'America/New_York', 'Asia/Kolkata'])
    expect(
      refusalCode(() => checkCalendarZone(zone)),
      zone,
    ).toBe('no error')
  for (const zone of ['Cairo', 'Africa/Cairoo', 'GMT+2'])
    expect(
      refusalCode(() => checkCalendarZone(zone)),
      zone,
    ).toBe('invalid_timezone')
})

it('accepts a window of exactly the calendar day cap and refuses one day more', () => {
  const { state, view } = fixture()
  const from = '2026-11-01'
  const atCap = { from, until: addCalendarDays(from, CALENDAR_LIMITS.days), timeZone: 'UTC' }
  expect(queryCalendar(state, view, atCap).from).toBe(from)
  const pastCap = { from, until: addCalendarDays(from, CALENDAR_LIMITS.days + 1), timeZone: 'UTC' }
  expect(refusalCode(() => queryCalendar(state, view, pastCap))).toBe('calendar_window')
})

it('shows exactly the event cap without claiming truncation, and flags the next row', () => {
  const { state, view, p } = fixture()
  const window = { from: '2026-12-01', until: '2026-12-02', timeZone: 'UTC' }
  const atCap = queryCalendar(datedRows(state, p, CALENDAR_LIMITS.events), view, window)
  expect(atCap.events).toHaveLength(CALENDAR_LIMITS.events)
  expect(atCap.total).toBe(CALENDAR_LIMITS.events)
  expect(atCap.truncated).toBe(false)
  const pastCap = queryCalendar(datedRows(state, p, CALENDAR_LIMITS.events + 1), view, window)
  expect(pastCap.events).toHaveLength(CALENDAR_LIMITS.events)
  expect(pastCap.total).toBe(CALENDAR_LIMITS.events + 1)
  expect(pastCap.truncated).toBe(true)
})
