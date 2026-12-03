/** DBS-305 a select column with no configured options refuses the cell, not the import. */
import { expect, it } from 'vitest'
import { createDatabase, addProperty } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import { planMarkdownImport } from '../src/databases/import-markdown'

function setup() {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Notes',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  state = addProperty(state, { id: newBlockId(), name: 'Status', type: 'text' })
  state = addProperty(state, {
    id: newBlockId(),
    name: 'Pick',
    type: 'select',
    config: { options: [] },
  } as never)
  // A select column whose config never reached the state: the case that used to crash the plan.
  ;(state.properties.find((p) => p.type === 'select') as { config?: unknown }).config = undefined
  return state
}

it('records a cell for a select column with no config as a bad value and keeps planning', () => {
  const state = setup()
  const plan = planMarkdownImport(state, [{ name: 'a.md', text: '---\nPick: x\n---\nbody' }])
  expect(plan.issues).toEqual([{ file: 'a.md', reason: 'bad_value', key: 'Pick' }])
  expect(plan.rows).toHaveLength(1)
  expect(plan.rows[0].frontmatterText).toContain('Pick: x')
})

it('imports the good cells in the same row and the good file beside it', () => {
  const state = setup()
  const plan = planMarkdownImport(state, [
    { name: 'bad.md', text: '---\nStatus: done\nPick: x\n---\nbody' },
    { name: 'good.md', text: '---\nStatus: open\n---\nbody' },
  ])
  const statusId = state.properties.find((p) => p.name === 'Status')!.id
  expect(plan.rows.map((r) => r.file)).toEqual(['bad.md', 'good.md'])
  expect(plan.rows[0].values[statusId]).toBe('done')
  expect(plan.rows[1].values[statusId]).toBe('open')
  expect(plan.issues).toEqual([{ file: 'bad.md', reason: 'bad_value', key: 'Pick' }])
})
