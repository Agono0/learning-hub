import { expect, it } from 'vitest'
import { createDatabase, addProperty, addRow } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import { databaseExportRows, exportDatabaseCsv } from '../src/databases/csv-export'

function fixture() {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Grouped export',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  state = addProperty(state, {
    id: newBlockId(),
    name: 'Status',
    type: 'select',
    config: {
      options: [
        { id: 'open', label: 'Open', color: 'blue' },
        { id: 'done', label: 'Done', color: 'green' },
      ],
    },
  })
  const status = state.properties[1].id
  for (const [title, option] of [
    ['One', 'open'],
    ['Two', 'done'],
    ['Three', 'open'],
    ['Four', 'done'],
    ['Five', null],
  ] as const)
    state = addRow(
      state,
      { id: newBlockId(), pageId: newBlockId(), title, values: { [status]: option } },
      1,
    )
  const view = structuredClone(state.views[0])
  view.config.visiblePropertyIds = state.properties.map((p) => p.id)
  view.config.groupBy = status
  return { state, view, status }
}

it('exports grouped rows with a group column, the group key and contiguous groups', () => {
  const { state, view } = fixture()
  const { properties, rows } = databaseExportRows(state, view)

  expect(properties.map((p) => p.name)).toEqual(['Title', 'Status'])
  expect(rows).toHaveLength(5)
  expect(new Set(rows.map((r) => r.row.title))).toEqual(
    new Set(['One', 'Two', 'Three', 'Four', 'Five']),
  )

  const labels = new Map<string | null, string>()
  for (const r of rows) {
    expect(r.groupKey).not.toBeUndefined()
    labels.set(r.groupKey, r.group as string)
  }
  expect(labels.get('open')).toBe('Open')
  expect(labels.get('done')).toBe('Done')
  expect(labels.get(null)).toBe('No value')

  // Every group's rows are adjacent, and each row keeps its own group's label.
  const keys = rows.map((r) => r.groupKey)
  const collapsed = keys.filter((k, i) => i === 0 || k !== keys[i - 1])
  expect(collapsed).toHaveLength(new Set(keys).size)
  for (const r of rows) expect(r.group).toBe(labels.get(r.groupKey))
})

it('writes the group label as the first CSV column and one row per member', () => {
  const { state, view } = fixture()
  const csv = exportDatabaseCsv(state, view, 'en', 'Group')
  const lines = csv
    .replace(/^\uFEFF/, '')
    .trimEnd()
    .split('\r\n')

  expect(lines[0]).toBe('Group,Title,Status')
  const body = lines.slice(1)
  expect(body).toHaveLength(5)

  const byTitle = new Map(body.map((line) => [line.split(',')[1], line.split(',')[0]]))
  expect(byTitle.get('One')).toBe('Open')
  expect(byTitle.get('Three')).toBe('Open')
  expect(byTitle.get('Two')).toBe('Done')
  expect(byTitle.get('Four')).toBe('Done')
  expect(byTitle.get('Five')).toBe('No value')

  const order = body.map((line) => line.split(',')[0])
  const collapsed = order.filter((g, i) => i === 0 || g !== order[i - 1])
  expect(collapsed).toHaveLength(new Set(order).size)
})

it('keeps each group contiguous when a sort makes the page boundary fall inside it', () => {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Rebucket',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  state = addProperty(state, {
    id: newBlockId(),
    name: 'Status',
    type: 'select',
    config: {
      options: [
        { id: 'a', label: 'A', color: 'blue' },
        { id: 'b', label: 'B', color: 'green' },
      ],
    },
  })
  const status = state.properties[1].id
  for (let i = 0; i < 1200; i++)
    state = addRow(
      state,
      {
        id: newBlockId(),
        pageId: newBlockId(),
        title: `R${String(i).padStart(4, '0')}`,
        values: { [status]: i % 2 === 0 ? 'a' : 'b' },
      },
      1,
    )
  const view = structuredClone(state.views[0])
  view.config.visiblePropertyIds = state.properties.map((p) => p.id)
  view.config.groupBy = status
  view.config.sorts = [{ propertyId: state.properties[0].id, direction: 'desc' }]

  const { rows } = databaseExportRows(state, view)
  expect(rows).toHaveLength(1200)
  const keys = rows.map((r) => r.groupKey)
  expect(new Set(keys).size).toBe(2)
  expect(keys.filter((k, i) => i === 0 || k !== keys[i - 1])).toHaveLength(2)
})
