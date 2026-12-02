import { describe, expect, it } from 'vitest'
import {
  compareClocks,
  markNeedsReview,
  mergeChecklist,
  mergeClocks,
  mergeField,
  mergeSet,
  mergeViewKey,
  orderRows,
  positionBetween,
  restoreRow,
  type CellEdit,
  type CellState,
  type ChecklistItem,
  type RowState,
} from '../src/collaborative/row-merge'

function edit(overrides: Partial<CellEdit> = {}): CellEdit {
  return {
    rowId: 'r1',
    field: 'title',
    value: 'b',
    kind: 'text',
    clock: { d2: 1 },
    authorId: 'bob',
    at: 100,
    ...overrides,
  }
}

function cell(overrides: Partial<CellState> = {}): CellState {
  return { value: 'a', clock: { d1: 2 }, authorId: 'alice', ...overrides }
}

describe('vector clocks', () => {
  it('orders clocks', () => {
    expect(compareClocks({ d1: 1 }, { d1: 2 })).toBe('before')
    expect(compareClocks({ d1: 2 }, { d1: 1 })).toBe('after')
    expect(compareClocks({ d1: 2 }, { d1: 2 })).toBe('equal')
    expect(compareClocks({ d1: 2 }, { d2: 1 })).toBe('concurrent')
  })

  it('joins clocks', () => {
    expect(mergeClocks({ d1: 2 }, { d2: 3, d1: 1 })).toEqual({ d1: 2, d2: 3 })
  })
})

describe('mergeField', () => {
  it('sets a cell that did not exist', () => {
    const out = mergeField(undefined, edit())
    expect(out.cell.value).toBe('b')
    expect(out.cell.clock).toEqual({ d2: 1 })
    expect(out.conflict).toBeUndefined()
  })

  it('takes a strictly later clock', () => {
    const out = mergeField(cell(), edit({ clock: { d1: 3 } }))
    expect(out.cell.value).toBe('b')
    expect(out.cell.clock).toEqual({ d1: 3 })
  })

  it('keeps the current value for an earlier clock', () => {
    const out = mergeField(cell(), edit({ clock: { d1: 1 } }))
    expect(out.cell.value).toBe('a')
    expect(out.conflict).toBeUndefined()
  })

  it('resolves a concurrent edit by the higher clock total and logs the loser', () => {
    const out = mergeField(cell(), edit({ clock: { d2: 1 } }))
    expect(out.cell.value).toBe('a')
    expect(out.conflict?.losingValue).toBe('b')
    expect(out.conflict?.winningValue).toBe('a')
    expect(out.conflict?.authorId).toBe('bob')
  })

  it('breaks a concurrent tie by author id', () => {
    const out = mergeField(
      cell({ clock: { d1: 1 }, authorId: 'alice' }),
      edit({ clock: { d2: 1 } }),
    )
    expect(out.cell.value).toBe('b')
    expect(out.conflict?.losingValue).toBe('a')
    expect(out.conflict?.authorId).toBe('alice')
  })

  it('merges multi-select as a set union with tombstones', () => {
    const out = mergeField(
      cell({ value: ['a', 'b'] }),
      edit({ kind: 'multi-select', value: ['b', 'c'], clock: { d2: 1 } }),
      new Set(['b']),
    )
    expect(out.cell.value).toEqual(['a', 'c'])
  })

  it('merges checklist per item id', () => {
    const current: ChecklistItem[] = [
      { id: '1', text: 'one', checked: false },
      { id: '2', text: 'two', checked: false },
    ]
    const incoming: ChecklistItem[] = [
      { id: '2', text: 'two', checked: true },
      { id: '3', text: 'three', checked: false },
    ]
    const out = mergeField(cell({ value: current }), edit({ kind: 'checklist', value: incoming }))
    expect(out.cell.value).toEqual([
      { id: '1', text: 'one', checked: false },
      { id: '2', text: 'two', checked: true },
      { id: '3', text: 'three', checked: false },
    ])
  })
})

describe('row order', () => {
  it('returns a midpoint', () => {
    expect(positionBetween(1, 2)).toBe(1.5)
    expect(positionBetween(1, 1.5)).toBe(1.25)
  })

  it('orders by position then device id', () => {
    const rows = [
      { rowId: 'a', position: 1, deviceId: 'd2' },
      { rowId: 'b', position: 1, deviceId: 'd1' },
      { rowId: 'c', position: 2, deviceId: 'd0' },
    ]
    expect(orderRows(rows).map((r) => r.rowId)).toEqual(['b', 'a', 'c'])
  })
})

describe('tombstones and views', () => {
  const deleted: RowState = {
    rowId: 'r1',
    cells: {},
    deleted: true,
    deletedClock: { d1: 1 },
    position: 0,
  }

  it('restores a row with a newer clock', () => {
    const out = restoreRow(deleted, edit({ clock: { d1: 2 } }))
    expect(out.deleted).toBe(false)
    expect(out.deletedClock).toBeUndefined()
  })

  it('keeps a row deleted for an older clock', () => {
    expect(restoreRow(deleted, edit({ clock: { d1: 1 } })).deleted).toBe(true)
  })

  it('logs a view key conflict', () => {
    const out = mergeViewKey('x', 'y', 'bob', 100)
    expect(out.value).toBe('y')
    expect(out.conflict?.losingValue).toBe('x')
  })

  it('does not log the same view value', () => {
    expect(mergeViewKey('x', 'x', 'bob', 100).conflict).toBeUndefined()
  })

  it('marks a cell for review after a schema retype', () => {
    const out = markNeedsReview({ ...deleted, deleted: false }, 'status')
    expect(out.needsReview).toEqual(['status'])
  })
})
