import { expect, it } from 'vitest'
import { createDatabase, addProperty, addRow } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import {
  queryTimeline,
  timelineUntil,
  timelinePosition,
  timelineTicks,
  timelineShift,
} from '../src/databases/timeline'
function fixture(): {
  state: import('../src/databases/types').DatabaseState
  view: import('../src/databases/types').DatabaseView
  propertyId: string
} {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Timeline',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  state = addProperty(state, { id: newBlockId(), name: 'When', type: 'date' })
  const propertyId = state.properties[1].id
  for (const [title, value] of [
    ['Span', { start: '2026-11-01', end: '2026-12-10', hasTime: false }],
    ['Milestone', { start: '2026-12-01', hasTime: false }],
    ['Timed', { start: '2026-11-30T23:30:00Z', hasTime: true }],
    ['Undated', null],
  ] as const)
    state = addRow(
      state,
      { id: newBlockId(), pageId: newBlockId(), title, values: { [propertyId]: value } },
      1,
    )
  const view = {
    ...state.views[0],
    layout: 'timeline' as const,
    config: {
      ...state.views[0].config,
      timeline: { datePropertyId: propertyId, zoom: 'week' as const, showToday: true },
    },
  }
  return { state: { ...state, views: [view] }, view, propertyId }
}
it('intersects ranges, preserves milestones and buckets timed values in the explicit zone', () => {
  const { state, view } = fixture(),
    window = { from: '2026-12-01', until: '2026-12-08', timeZone: 'Africa/Cairo' }
  const result = queryTimeline(state, view, window)
  expect(result.total).toBe(3)
  expect(result.events[0].clippedStart).toBe(true)
  expect(result.events[0].clippedEnd).toBe(true)
  expect(result.events.find((e) => e.row.title === 'Milestone')?.milestone).toBe(true)
  expect(result.events.find((e) => e.row.title === 'Timed')?.startDay).toBe('2026-12-01')
  expect(result.undatedTotal).toBe(1)
  expect(queryTimeline(state, view, { ...window, timeZone: 'America/New_York' }).total).toBe(2)
  expect(timelinePosition(result.events[0], window)).toEqual({ start: 0, width: 1 })
})
it('search and saved filters apply equally to scheduled and undated rows', () => {
  const { state, view } = fixture(),
    window = { from: '2026-12-01', until: '2026-12-08', timeZone: 'UTC' }
  expect(queryTimeline(state, view, { ...window, search: 'Undated' })).toMatchObject({
    total: 0,
    undatedTotal: 1,
  })
  const filtered = structuredClone(view)
  filtered.config.filter = {
    op: 'and',
    items: [{ propertyId: state.properties[0].id, operator: 'contains', value: 'Milestone' }],
  }
  expect(queryTimeline(state, filtered, window)).toMatchObject({ total: 1, undatedTotal: 0 })
})
it('caps returned events and undated rows with honest totals, refuses invalid windows/zones/setup', () => {
  const { state, view, propertyId } = fixture()
  const rows = Array.from({ length: 1101 }, (_, index) => ({
    ...state.rows[0],
    id: newBlockId(),
    title: String(index),
    values: { [propertyId]: { start: '2026-12-01', hasTime: false } },
  }))
  rows.push(
    ...Array.from({ length: 102 }, () => ({ ...state.rows[3], id: newBlockId(), values: {} })),
  )
  const window = { from: '2026-12-01', until: '2026-12-08', timeZone: 'UTC' }
  const result = queryTimeline({ ...state, rows }, view, window)
  expect(result.total).toBe(1101)
  expect(result.events).toHaveLength(1000)
  expect(result.truncated).toBe(true)
  expect(result.undated).toHaveLength(100)
  expect(result.undatedTotal).toBe(102)
  expect(() => queryTimeline(state, view, { ...window, until: '2030-01-01' })).toThrow('1096')
  expect(() => queryTimeline(state, view, { ...window, from: '2026-02-30' })).toThrow(
    'valid calendar day',
  )
  expect(() => queryTimeline(state, view, { ...window, timeZone: 'invalid/zone' })).toThrow(
    'valid IANA',
  )
  expect(() =>
    queryTimeline(state, { ...view, config: { ...view.config, timeline: undefined } }, window),
  ).toThrow('Choose a date property')
})
it('scale windows are bounded, month/quarter endpoints clamp rather than roll over', () => {
  expect(timelineUntil('2026-01-31', 'day')).toBe('2026-02-14')
  expect(timelineUntil('2026-01-31', 'week')).toBe('2026-03-28')
  expect(timelineUntil('2026-08-31', 'month')).toBe('2027-02-28')
  expect(timelineUntil('2028-02-29', 'quarter')).toBe('2030-02-28')
})
it('reuses multi-select query group membership and puts missing group values last', () => {
  let { state, view } = fixture()
  const groupId = newBlockId()
  state = addProperty(state, {
    id: groupId,
    name: 'Team',
    type: 'multi_select',
    config: {
      options: [
        { id: 'b', label: 'Beta', color: 'blue' },
        { id: 'a', label: 'Alpha', color: 'red' },
      ],
    },
  })
  state.rows[0].values[groupId] = ['a', 'b']
  state.rows[1].values[groupId] = ['a']
  view = { ...view, config: { ...view.config, groupBy: groupId } }
  const result = queryTimeline(state, view, {
    from: '2026-12-01',
    until: '2026-12-08',
    timeZone: 'Africa/Cairo',
  })
  expect(result.groups.map((group) => group.key)).toEqual(['b', 'a', null])
  expect(result.groups[0].rowIds).toContain(state.rows[0].id)
  expect(result.groups[1].rowIds).toContain(state.rows[0].id)
  expect(result.groups[2].rowIds).toContain(state.rows[2].id)
})

it('axis month and quarter ticks use civil boundaries rather than fixed day guesses', () => {
  expect(timelineTicks('2026-12-15', '2027-04-01', 'month')).toEqual([
    '2026-12-15',
    '2027-01-01',
    '2027-02-01',
    '2027-03-01',
  ])
  expect(timelineTicks('2026-11-15', '2027-08-01', 'quarter')).toEqual([
    '2026-11-15',
    '2027-01-01',
    '2027-04-01',
    '2027-07-01',
  ])
})

it('period navigation uses civil month clamp in both directions', () => {
  expect(timelineShift('2026-08-31', 'month', 1)).toBe('2027-02-28')
  expect(timelineShift('2026-08-31', 'month', -1)).toBe('2026-02-28')
  expect(timelineShift('2028-02-29', 'quarter', -1)).toBe('2026-02-28')
})
