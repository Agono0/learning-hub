import { describe, expect, it } from 'vitest'
import {
  addProperty,
  addRow,
  createDatabase,
  groupedRowIds,
  isGroupCollapsed,
  loadViewConfig,
  toggleCollapsedGroup,
} from '../src/databases/index'

// DBS-148: a collapsed group keeps its header and hides its rows, and the state survives a reload.

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seed() {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'DB',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, {
    id: id(6),
    name: 'Status',
    type: 'select',
    config: { options: [{ id: 'a', label: 'A', color: 'blue' }] },
  })
  for (const n of [10, 11])
    s = addRow(s, { id: id(n), pageId: id(n + 100), title: `Row ${n}`, values: { [id(6)]: 'a' } }, n)
  return s
}

describe('group collapse state (DBS-148)', () => {
  it('keeps the collapsed keys a stored view carries and drops anything that is not a key', () => {
    const s = seed()
    const view = s.views[0]
    const loaded = loadViewConfig(s, {
      ...view,
      config: { ...view.config, collapsedGroups: ['a', 'a', 7, null] },
    })
    expect(loaded.config.collapsedGroups).toEqual(['a'])
  })

  it('toggles one group without mutating the list it was given', () => {
    const collapsed = ['b']
    expect(toggleCollapsedGroup(collapsed, 'a')).toEqual(['b', 'a'])
    expect(toggleCollapsedGroup(collapsed, 'b')).toEqual([])
    expect(collapsed).toEqual(['b'])
  })

  it('treats the no-value group as a collapsible group of its own', () => {
    expect(toggleCollapsedGroup([], null)).toEqual([''])
    expect(isGroupCollapsed([''], null)).toBe(true)
    expect(isGroupCollapsed([''], 'a')).toBe(false)
  })

  it('hides the rows of a collapsed group and keeps its header', () => {
    const result = {
      rows: [
        { id: id(10) } as never,
        { id: id(11) } as never,
      ],
      groups: [{ key: 'a', label: 'A', rowIds: [id(10), id(11)] }],
      total: 2,
      nextOffset: null,
    }
    expect(groupedRowIds(result, [])).toEqual([id(10), id(11)])
    expect(groupedRowIds(result, ['a'])).toEqual([])
  })
})
