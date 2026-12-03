import { describe, expect, it } from 'vitest'
import {
  addProperty,
  addRow,
  createDatabase,
  mergeRows,
  undoMerge,
  type DatabaseState,
} from '../src/databases/index'
const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
function seed(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'DB',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Note', type: 'text' })
  s = addProperty(s, {
    id: id(7),
    name: 'Tags',
    type: 'multi_select',
    config: {
      options: [
        { id: 'x', label: 'x', color: 'red' },
        { id: 'y', label: 'y', color: 'blue' },
        { id: 'z', label: 'z', color: 'green' },
      ],
    },
  })
  s = addRow(s, { id: id(10), pageId: id(110), title: 'Acme', values: { [id(7)]: ['x'] } }, 1)
  s = addRow(
    s,
    {
      id: id(11),
      pageId: id(111),
      title: 'Acme Inc',
      values: { [id(6)]: 'from the form', [id(7)]: ['y', 'x'] },
    },
    2,
  )
  return s
}
describe('duplicate merge (DBS-469)', () => {
  it('keeps the survivor values and trashes the absorbed rows in one operation', () => {
    const s = seed(),
      { state, record } = mergeRows(s, { survivorId: id(10), absorbedIds: [id(11)], now: 5 })
    expect(state.rows.find((r) => r.id === id(10))?.title).toBe('Acme')
    expect(state.rows.find((r) => r.id === id(11))?.deletedAt).toBe(5)
    expect(record.kept[id(4)]).toBe(id(10))
    expect(record.previous[id(4)]).toBe('Acme')
    expect(s.rows.find((r) => r.id === id(11))?.deletedAt).toBeNull()
  })
  it('takes the picked row value per property', () => {
    const s = seed(),
      { state } = mergeRows(s, {
        survivorId: id(10),
        absorbedIds: [id(11)],
        picks: { [id(4)]: id(11), [id(6)]: id(11) },
        now: 5,
      })
    const survivor = state.rows.find((r) => r.id === id(10))
    expect(survivor?.title).toBe('Acme Inc')
    expect(survivor?.values[id(6)]).toBe('from the form')
  })
  it('unions multi-value properties without duplicates', () => {
    const s = seed(),
      { state } = mergeRows(s, { survivorId: id(10), absorbedIds: [id(11)], now: 5 })
    expect(state.rows.find((r) => r.id === id(10))?.values[id(7)]).toEqual(['x', 'y'])
  })
  it('undoes back to the original group and values', () => {
    const s = seed(),
      merged = mergeRows(s, { survivorId: id(10), absorbedIds: [id(11)], now: 5 }),
      back = undoMerge(merged.state, merged.record, 6)
    expect(back.rows.find((r) => r.id === id(11))?.deletedAt).toBeNull()
    expect(back.rows.find((r) => r.id === id(10))?.title).toBe('Acme')
    expect(back.rows.find((r) => r.id === id(10))?.values[id(7)]).toEqual(['x'])
  })
  it('refuses a self merge, an empty group and a pick outside the group', () => {
    const s = seed()
    expect(() => mergeRows(s, { survivorId: id(10), absorbedIds: [], now: 5 })).toThrow(
      'at least one absorbed row',
    )
    expect(() => mergeRows(s, { survivorId: id(10), absorbedIds: [id(10)], now: 5 })).toThrow(
      'absorbed into itself',
    )
    expect(() =>
      mergeRows(s, {
        survivorId: id(10),
        absorbedIds: [id(11)],
        picks: { [id(6)]: id(12) },
        now: 5,
      }),
    ).toThrow('from a row in the group')
  })
})
