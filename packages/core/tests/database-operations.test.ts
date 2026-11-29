import { describe, expect, it } from 'vitest'
import {
  createDatabase,
  addProperty,
  renameProperty,
  reorderProperties,
  trashProperty,
  restoreProperty,
  addRow,
  setCell,
  setRowDeleted,
  configureProperty,
  validateDatabase,
} from '../src/databases/index'
const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
const seed = () =>
  createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'دراسة',
    titlePropertyId: id(4),
    viewId: id(5),
  })
describe('pure database operations', () => {
  it('creates one title and table view without side effects', () => {
    const s = seed()
    validateDatabase(s)
    expect(s.rows).toEqual([])
    expect(s.properties[0].type).toBe('title')
    expect(s.views[0].config.visiblePropertyIds).toEqual([id(4)])
  })
  it('adds a property without rewriting existing rows and preserves ids on rename/order/trash/restore', () => {
    let s = addRow(seed(), { id: id(10), pageId: id(11), title: 'A' }, 1)
    const rows = s.rows
    s = addProperty(s, { id: id(6), name: 'Count', type: 'number' })
    expect(s.rows).toBe(rows)
    s = setCell(s, id(10), id(6), 8, 2)
    const values = s.rows[0].values
    s = renameProperty(s, id(6), 'العدد')
    s = reorderProperties(s, [id(6), id(4)])
    s = trashProperty(s, id(6), 3)
    s = restoreProperty(s, id(6))
    expect(s.rows[0].values).toBe(values)
    expect(s.properties.find((p) => p.id === id(6))?.name).toBe('العدد')
    validateDatabase(s)
  })
  it('cannot add or delete another title, reuse property/row/page ids or write computed cells', () => {
    const s = seed()
    expect(() => addProperty(s, { id: id(6), name: 'Title2', type: 'title' })).toThrow('already')
    expect(() => trashProperty(s, id(4), 1)).toThrow('title')
    let n = addProperty(s, { id: id(6), name: 'Created', type: 'created_time' })
    n = addRow(n, { id: id(10), pageId: id(11) }, 1)
    expect(() => setCell(n, id(10), id(6), 3, 2)).toThrow('Computed')
    expect(() => addRow(n, { id: id(12), pageId: id(11) }, 2)).toThrow('already')
    expect(() => addProperty(n, { id: id(6), name: 'Again', type: 'text' })).toThrow('already')
  })
  it('edits title in row metadata and never writes title cells', () => {
    const s = addRow(seed(), { id: id(10), pageId: id(11) }, 1)
    const n = setCell(s, id(10), id(4), 'جديد', 2)
    expect(n.rows[0].title).toBe('جديد')
    expect(n.rows[0].values).toEqual({})
    expect(s.rows[0].title).toBe('')
    expect(() => setCell(n, id(10), id(4), 'Old', 1)).toThrow('precedes')
  })
  it('soft deletes/restores rows while retaining values and refusing edits in trash', () => {
    let s = addProperty(seed(), { id: id(6), name: 'Count', type: 'number' })
    s = addRow(s, { id: id(10), pageId: id(11), values: { [id(6)]: 42 } }, 1)
    s = setRowDeleted(s, id(10), true, 2)
    expect(() => setCell(s, id(10), id(6), 0, 3)).toThrow('unavailable')
    s = setRowDeleted(s, id(10), false, 3)
    expect(s.rows[0].values[id(6)]).toBe(42)
  })
  it('renames select options without cell writes and refuses destructive option removal', () => {
    let s = addProperty(seed(), {
      id: id(6),
      name: 'Status',
      type: 'select',
      config: { options: [{ id: 'a', label: 'A', color: 'blue' }] },
    })
    s = addRow(s, { id: id(10), pageId: id(11), values: { [id(6)]: 'a' } }, 1)
    const rows = s.rows
    const next = configureProperty(s, id(6), {
      options: [{ id: 'a', label: 'عنوان', color: 'red' }],
    })
    expect(next.rows).toBe(rows)
    expect(() => configureProperty(s, id(6), { options: [] })).toThrow('defined')
  })
  it('rejects malformed loaded state and unknown/deleted-property writes', () => {
    let s = seed()
    expect(() => validateDatabase({ ...s, rows: [{ id: id(10) } as never] })).toThrow()
    s = addProperty(s, { id: id(6), name: 'Count', type: 'number' })
    s = trashProperty(s, id(6), 1)
    expect(() => addRow(s, { id: id(10), pageId: id(11), values: { [id(6)]: 5 } }, 2)).toThrow(
      'unavailable',
    )
  })
  it('enforces property cap and complete reorder permutations', () => {
    let s = seed()
    for (let n = 10; n < 109; n++) s = addProperty(s, { id: id(n), name: 'Property', type: 'text' })
    expect(() => addProperty(s, { id: id(200), name: 'Overflow', type: 'text' })).toThrow('limit')
    expect(() => reorderProperties(s, [id(4), id(4)])).toThrow('every')
  })
})
