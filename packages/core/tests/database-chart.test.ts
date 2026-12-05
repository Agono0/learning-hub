import { expect, it } from 'vitest'
import { createDatabase, addProperty, addRow, trashProperty } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import {
  chartAggregate,
  chartColorIndex,
  chartDateBucket,
  queryChart,
} from '../src/databases/chart'
import type { ChartSettings } from '../src/databases/chart'
function fixture() {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Charts',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  state = addProperty(state, { id: newBlockId(), name: 'Category', type: 'text' })
  state = addProperty(state, { id: newBlockId(), name: 'Value', type: 'number' })
  const group = state.properties[1].id,
    metric = state.properties[2].id
  const settings: ChartSettings = {
    chartType: 'bar',
    groupPropertyId: group,
    metricPropertyId: metric,
    aggregation: 'sum',
    dateGranularity: 'month',
  }
  const view = {
    ...state.views[0],
    layout: 'chart' as const,
    config: { ...state.views[0].config, chart: settings },
  }
  state = { ...state, views: [view] }
  return { state, view, group, metric }
}
it('distinguishes empty numeric aggregates from genuine zero and refuses unsafe overflow', () => {
  for (const op of ['sum', 'average', 'min', 'max'] as const) {
    expect(chartAggregate([null, null], op).value).toBeNull()
    expect(chartAggregate([0, null], op)).toEqual({ value: 0, numericCount: 1 })
  }
  expect(chartAggregate([null, 0, 2], 'count').value).toBe(3)
  expect(chartAggregate([2, 4, null], 'average').value).toBe(3)
  expect(chartAggregate([-5, 2], 'min').value).toBe(-5)
  expect(() => chartAggregate([Number.MAX_SAFE_INTEGER, 1], 'sum')).toThrow('safe')
  expect(() => chartAggregate([Infinity], 'max')).toThrow('safe')
})
it('returns read-only filtered groups and flags negative donuts', () => {
  const fixtureData = fixture()
  let { state } = fixtureData
  const { view, group, metric } = fixtureData
  for (const [title, category, value] of [
    ['keep A', 'A', 2],
    ['keep B', 'B', -2],
    ['drop', 'C', 7],
    ['keep empty', 'D', null],
  ] as const)
    state = addRow(
      state,
      {
        id: newBlockId(),
        pageId: newBlockId(),
        title,
        values: { [group]: category, [metric]: value },
      },
      1,
    )
  const before = JSON.stringify(state),
    r = queryChart(state, view, { timeZone: 'UTC', search: 'keep' })
  expect(r.total).toBe(0)
  expect(r.table).toHaveLength(3)
  expect(r.table.find((g) => g.label === 'D')?.value).toBeNull()
  expect(r.donutAllowed).toBe(false)
  expect(JSON.stringify(state)).toBe(before)
  expect(chartColorIndex('A')).toBe(chartColorIndex('A'))
  expect(r.groups.every((g) => g.colorIndex >= 0 && g.colorIndex <= 8)).toBe(true)
})
it('recomputes Other average/min/max using underlying rows, not aggregates', () => {
  for (const aggregation of ['average', 'min', 'max'] as const) {
    const fixtureData = fixture()
    let { state, view } = fixtureData
    const { group, metric } = fixtureData
    view = { ...view, config: { ...view.config, chart: { ...view.config.chart, aggregation } } }
    for (let i = 0; i < 14; i++) {
      state = addRow(
        state,
        {
          id: newBlockId(),
          pageId: newBlockId(),
          title: String(i),
          values: { [group]: String(i), [metric]: i < 12 ? 100 + i : 0 },
        },
        1,
      )
      if (i === 13)
        for (let j = 0; j < 3; j++)
          state = addRow(
            state,
            {
              id: newBlockId(),
              pageId: newBlockId(),
              title: 'extra',
              values: { [group]: String(i), [metric]: 2 },
            },
            1,
          )
    }
    const r = queryChart(state, view, { timeZone: 'UTC' }),
      other = r.groups.find((g) => g.key === 'other:')!
    expect(r.groups).toHaveLength(13)
    expect(other.rowCount).toBe(5)
    expect(other.value).toBe(aggregation === 'average' ? 1.2 : aggregation === 'min' ? 0 : 2)
    expect(other.members).toHaveLength(2)
  }
})
it('uses Monday weeks and viewer-local timed dates, keeps date-only civil dates', () => {
  expect(
    chartDateBucket({ start: '2026-11-30T23:30:00Z', hasTime: true }, 'day', 'Africa/Cairo'),
  ).toBe('2026-12-01')
  expect(
    chartDateBucket({ start: '2026-12-01', hasTime: false }, 'week', 'America/Los_Angeles'),
  ).toBe('2026-11-30')
  expect(chartDateBucket({ start: '2026-12-01', hasTime: false }, 'year', 'UTC')).toBe('2026')
})
it('requires explicit setup, supported line order and safe limits', () => {
  const { state, view, group } = fixture()
  expect(() =>
    queryChart(
      state,
      { ...view, config: { ...view.config, chart: { ...view.config.chart, chartType: 'line' } } },
      { timeZone: 'UTC' },
    ),
  ).toThrow('Line')
  expect(() =>
    queryChart(
      state,
      {
        ...view,
        config: { ...view.config, chart: { ...view.config.chart, groupPropertyId: null } },
      },
      { timeZone: 'UTC' },
    ),
  ).toThrow('group')
  expect(() => queryChart(state, view, { timeZone: 'bad/zone' })).toThrow()
  expect(() =>
    queryChart({ ...state, rows: Array(50001).fill({}) }, view, { timeZone: 'UTC' }),
  ).toThrow('50000')
  const trashed = trashProperty(state, group, 1)
  expect(trashed.views[0].config.chart?.groupPropertyId).toBeNull()
})
it('supports number cards with no grouping', () => {
  const { state, view } = fixture()
  expect(
    queryChart(
      state,
      {
        ...view,
        config: {
          ...view.config,
          chart: {
            ...view.config.chart,
            chartType: 'number',
            groupPropertyId: null,
            aggregation: 'count',
          },
        },
      },
      { timeZone: 'UTC' },
    ).total,
  ).toBe(0)
})
it('deduplicates multi-select membership in Other and overall numeric aggregates', () => {
  const fixtureData = fixture()
  let { state, view } = fixtureData
  const { metric } = fixtureData
  const options = Array.from({ length: 15 }, (_, i) => ({
    id: newBlockId(),
    label: `Tag ${i}`,
    color: 'blue',
  }))
  state = addProperty(state, {
    id: newBlockId(),
    name: 'Tags',
    type: 'multi_select',
    config: { options },
  })
  const tags = state.properties.at(-1)!.id
  view = {
    ...view,
    config: {
      ...view.config,
      chart: { ...view.config.chart, groupPropertyId: tags, aggregation: 'average' },
    },
  }
  for (let i = 0; i < 12; i++)
    state = addRow(
      state,
      {
        id: newBlockId(),
        pageId: newBlockId(),
        title: `Top ${i}`,
        values: { [tags]: [options[i].id], [metric]: 100 + i },
      },
      1,
    )
  state = addRow(
    state,
    {
      id: newBlockId(),
      pageId: newBlockId(),
      title: 'Shared low',
      values: { [tags]: options.slice(12).map((o) => o.id), [metric]: 2 },
    },
    1,
  )
  state = addRow(
    state,
    {
      id: newBlockId(),
      pageId: newBlockId(),
      title: 'Second low',
      values: { [tags]: [options[14].id], [metric]: 4 },
    },
    1,
  )
  const result = queryChart(state, view, { timeZone: 'UTC' })
  expect(result.multiMembership).toBe(true)
  const other = result.groups.at(-1)!
  expect(other.key).toBe('other:')
  expect(other.rowCount).toBe(2)
  expect(other.numericCount).toBe(2)
  expect(other.value).toBe(3)
  expect(result.rowCount).toBe(14)
  expect(result.numericCount).toBe(14)
})
it('refuses excess distinct groups and orders numbers numerically', () => {
  const fixtureData = fixture()
  let { state, view } = fixtureData
  const { metric } = fixtureData
  view = {
    ...view,
    config: {
      ...view.config,
      chart: { ...view.config.chart, chartType: 'line', groupPropertyId: metric },
    },
  }
  for (const value of [10, -10, 2, null])
    state = addRow(
      state,
      { id: newBlockId(), pageId: newBlockId(), title: String(value), values: { [metric]: value } },
      1,
    )
  const result = queryChart(state, view, { timeZone: 'UTC' })
  expect(result.table.map((g) => g.key)).toEqual(['number:-10', 'number:2', 'number:10', 'empty:'])
  const row = state.rows[0]
  const rows = Array.from({ length: 1001 }, (_, i) => ({
    ...row,
    id: newBlockId(),
    values: { [metric]: i },
  }))
  expect(() => queryChart({ ...state, rows }, view, { timeZone: 'UTC' })).toThrow('1000 groups')
})

it('applies saved filters to numeric aggregation before grouping', () => {
  let { state } = fixture()
  const property = state.properties[2].id
  const selected = {
    ...state.views[0],
    config: {
      ...state.views[0].config,
      filter: {
        op: 'and' as const,
        items: [{ propertyId: property, operator: 'gt' as const, value: 5 }],
      },
    },
  }
  for (const value of [2, 7, 9])
    state = addRow(
      state,
      {
        id: newBlockId(),
        pageId: newBlockId(),
        title: String(value),
        values: { [property]: value },
      },
      1,
    )
  const result = queryChart(state, selected, { timeZone: 'UTC' })
  expect(result.rowCount).toBe(2)
  expect(result.total).toBe(16)
})
