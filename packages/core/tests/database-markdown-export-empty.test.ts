import { expect, it } from 'vitest'
import { createDatabase, addProperty, addRow } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import { exportDatabaseMarkdown } from '../src/databases/markdown-export'

function fixture() {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Markdown',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  state = addProperty(state, { id: newBlockId(), name: 'Done', type: 'checkbox' })
  const view = structuredClone(state.views[0])
  view.config.visiblePropertyIds = state.properties.map((p) => p.id)
  return { state, view, done: state.properties[1].id }
}

it('writes the header alone when there are no rows, and no empty group heading', () => {
  const { state, view } = fixture()
  const markdown = exportDatabaseMarkdown(state, view)
  expect(markdown).toBe('| Title | Done |\n| --- | --- |\n')
  expect(markdown).not.toContain('###')
})

it('still writes a row table when rows exist, so the empty case is not the default', () => {
  const { state, view, done } = fixture()
  const withRow = addRow(
    state,
    {
      id: newBlockId(),
      pageId: newBlockId(),
      title: 'Only',
      values: { [done]: true },
    },
    1,
  )
  const markdown = exportDatabaseMarkdown(withRow, view)
  expect(markdown).toBe('| Title | Done |\n| --- | --- |\n| Only | [x] |\n')
  expect(markdown).not.toBe(exportDatabaseMarkdown(state, view))
})

it('keeps the empty header when every row is deleted', () => {
  const { state, view, done } = fixture()
  const withRow = addRow(
    state,
    { id: newBlockId(), pageId: newBlockId(), title: 'Gone', values: { [done]: false } },
    1,
  )
  const deleted = {
    ...withRow,
    rows: withRow.rows.map((r) => ({ ...r, deletedAt: Date.now() })),
  }
  expect(exportDatabaseMarkdown(deleted, view)).toBe('| Title | Done |\n| --- | --- |\n')
})
