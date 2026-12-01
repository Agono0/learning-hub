import { describe, expect, it } from 'vitest'
import {
  GRID_CELL_LIMIT,
  GRID_CONFIRM_CELLS,
  GRID_NEW_ROW_LIMIT,
  addProperty,
  addRow,
  createDatabase,
  planGridWrite,
} from '../src/databases/index'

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
  for (let n = 6; n <= 11; n++) s = addProperty(s, { id: id(n), name: `N${n}`, type: 'number' })
  return addRow(s, { id: id(20), pageId: id(21), title: 'row', values: {} }, 1)
}

const props = (n: number) => Array.from({ length: n }, (_, i) => id(6 + i))
const tsv = (rows: number, cols: number) =>
  Array.from({ length: rows }, () => Array.from({ length: cols }, () => '1').join('\t')).join('\n')

describe('grid write limits (DBS-228)', () => {
  it('appends exactly the new-row limit and refuses the row past it', () => {
    const s = seed()
    const atLimit = planGridWrite(s, {
      op: 'paste',
      text: tsv(GRID_NEW_ROW_LIMIT + 1, 1),
      rowIds: [id(20)],
      propertyIds: props(1),
    })
    expect(atLimit.newRows).toBe(GRID_NEW_ROW_LIMIT)
    expect(() =>
      planGridWrite(s, {
        op: 'paste',
        text: tsv(GRID_NEW_ROW_LIMIT + 2, 1),
        rowIds: [id(20)],
        propertyIds: props(1),
      }),
    ).toThrow(/new rows/)
  })

  it('refuses a paste past the cell limit before it counts new rows', () => {
    const s = seed()
    const rows = Math.ceil(GRID_CELL_LIMIT / 6) + 1
    expect(rows * 6).toBeGreaterThan(GRID_CELL_LIMIT)
    expect(() =>
      planGridWrite(s, {
        op: 'paste',
        text: tsv(rows, 6),
        rowIds: [id(20)],
        propertyIds: props(6),
      }),
    ).toThrow(/cells at once/)
  })

  it('asks for confirmation above the confirm threshold, and not at it', () => {
    const s = seed()
    const at = planGridWrite(s, {
      op: 'paste',
      text: tsv(GRID_CONFIRM_CELLS / 5, 5),
      rowIds: [id(20)],
      propertyIds: props(5),
    })
    expect(at.cellCount).toBe(GRID_CONFIRM_CELLS)
    expect(at.needsConfirm).toBe(false)

    const over = planGridWrite(s, {
      op: 'paste',
      text: tsv(GRID_CONFIRM_CELLS / 5 + 1, 5),
      rowIds: [id(20)],
      propertyIds: props(5),
    })
    expect(over.cellCount).toBeGreaterThan(GRID_CONFIRM_CELLS)
    expect(over.needsConfirm).toBe(true)
  })

  it('refuses a fill past the cell limit', () => {
    const s = seed()
    // Filling down covers (rows - 1) lanes of propertyIds.length cells each.
    const rowIds = Array.from({ length: Math.ceil(GRID_CELL_LIMIT / 6) + 2 }, () => id(20))
    expect(() =>
      planGridWrite(s, { op: 'fill', direction: 'down', rowIds, propertyIds: props(6) }),
    ).toThrow(/cells at once/)
  })
})
