import { expect, it } from 'vitest'
import { createDatabase, addProperty, addRow } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import { exportDatabaseCsv, databaseExportRows } from '../src/databases/csv-export'
import { exportDatabaseMarkdown } from '../src/databases/markdown-export'
import { parseDatabaseDelimited, planDatabaseImport } from '../src/databases/csv-import'
function fixture() {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Transfer',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  state = addProperty(state, { id: newBlockId(), name: 'Score', type: 'number' })
  state = addProperty(state, { id: newBlockId(), name: 'Private', type: 'text' })
  for (const [title, score] of [
    ['عربي', 2],
    ['A|B\nC', -1],
    ['=CMD()', 9],
  ] as const)
    state = addRow(
      state,
      {
        id: newBlockId(),
        pageId: newBlockId(),
        title,
        values: { [state.properties[1].id]: score, [state.properties[2].id]: 'secret' },
      },
      1,
    )
  const view = structuredClone(state.views[0])
  view.config.visiblePropertyIds = state.properties.slice(0, 2).map((p) => p.id)
  return { state, view }
}
it('exports every matching row, only visible columns in order, with stable sorting and BOM', () => {
  const { state, view } = fixture()
  view.config.sorts = [{ propertyId: state.properties[1].id, direction: 'asc' }]
  view.config.filter.items = [{ propertyId: state.properties[1].id, operator: 'lt', value: 5 }]
  const csv = exportDatabaseCsv(state, view)
  expect(csv.startsWith('\uFEFF')).toBe(true)
  expect(csv).not.toContain('secret')
  expect(csv).toContain('"A|B\nC",-1')
  expect(parseDatabaseDelimited(csv, { header: true }).rows.map((r) => r.cells[1])).toEqual([
    '-1',
    '2',
  ])
  const imported = planDatabaseImport(
    { ...state, rows: [] },
    {
      source: csv,
      header: true,
      mapping: view.config.visiblePropertyIds,
      locale: { decimal: '.', dateOrder: 'iso' },
      onDuplicate: 'skip',
      createOptions: false,
    },
  )
  expect(imported.rows.map((r) => r.title)).toEqual(['A|B\nC', 'عربي'])
})
it('neutralizes spreadsheet formulas in text without changing numeric negatives', () => {
  const { state, view } = fixture(),
    csv = exportDatabaseCsv(state, view)
  expect(csv).toContain("'=CMD()")
  expect(csv).toContain(',-1')
})
it('escapes Markdown and respects groups and property order', () => {
  const f = fixture()
  let state = f.state
  const view = f.view
  const md = exportDatabaseMarkdown(state, view)
  expect(md).toContain('A\\|B<br>C')
  expect(md).not.toContain('secret')
  view.config.groupBy = state.properties[1].id
  expect(() => databaseExportRows(state, view)).toThrow()
  state = addProperty(state, { id: newBlockId(), name: 'Done', type: 'checkbox' })
  view.config.groupBy = state.properties.at(-1)!.id
  expect(exportDatabaseMarkdown(state, view)).toContain('### No value')
})
