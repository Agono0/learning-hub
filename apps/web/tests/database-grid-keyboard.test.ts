import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { nextGridCell, tabGridCell } from '../src/components/databases/grid-navigation'

/**
 * Database table keyboard and screen-reader wiring.
 *
 * The movement math is exercised for real. The markup contract is a source scan:
 * the table renders as an ARIA grid with one Tab stop, the sort state reaches
 * the column headers, and arrow keys do not steal keys from text editors.
 */

const here = dirname(fileURLToPath(import.meta.url))
const src = (rel: string) => readFileSync(join(resolve(here, '..'), rel), 'utf8')

const rows = ['r1', 'r2', 'r3']
const columns = ['title', 'status', 'due']

describe('nextGridCell', () => {
  it('steps down, up, right and left', () => {
    expect(nextGridCell(rows, columns, { rowId: 'r1', propertyId: 'title' }, 1, 0)).toEqual({
      rowId: 'r2',
      propertyId: 'title',
    })
    expect(nextGridCell(rows, columns, { rowId: 'r2', propertyId: 'status' }, -1, 0)).toEqual({
      rowId: 'r1',
      propertyId: 'status',
    })
    expect(nextGridCell(rows, columns, { rowId: 'r2', propertyId: 'status' }, 0, 1)).toEqual({
      rowId: 'r2',
      propertyId: 'due',
    })
    expect(nextGridCell(rows, columns, { rowId: 'r2', propertyId: 'status' }, 0, -1)).toEqual({
      rowId: 'r2',
      propertyId: 'title',
    })
  })

  it('stops at the edges instead of wrapping', () => {
    expect(nextGridCell(rows, columns, { rowId: 'r1', propertyId: 'title' }, -1, 0)).toBeNull()
    expect(nextGridCell(rows, columns, { rowId: 'r3', propertyId: 'title' }, 1, 0)).toBeNull()
    expect(nextGridCell(rows, columns, { rowId: 'r1', propertyId: 'title' }, 0, -1)).toBeNull()
    expect(nextGridCell(rows, columns, { rowId: 'r1', propertyId: 'due' }, 0, 1)).toBeNull()
  })

  it('returns null for a cell that is not rendered', () => {
    expect(nextGridCell(rows, columns, { rowId: 'gone', propertyId: 'title' }, 1, 0)).toBeNull()
    expect(nextGridCell(rows, columns, { rowId: 'r1', propertyId: 'gone' }, 0, 1)).toBeNull()
    expect(nextGridCell([], columns, { rowId: 'r1', propertyId: 'title' }, 1, 0)).toBeNull()
  })
})

describe('database table markup', () => {
  const table = src('src/components/databases/DatabaseTable.tsx')

  it('renders as an ARIA grid with counted rows and columns', () => {
    expect(table).toContain('role="grid"')
    expect(table).toContain(
      'aria-rowcount={(groupedRows ? groupedRows.length : result.rows.length) + 1}',
    )
    expect(table).toContain('aria-colcount={columns.length + 1}')
    expect(table).toContain('role="row"')
    expect(table).toContain('role="gridcell"')
    expect(table).toContain('role="columnheader"')
    expect(table).toContain('aria-rowindex')
    expect(table).toContain('aria-colindex')
  })

  it('exposes the view sort direction on the column headers', () => {
    expect(table).toContain('aria-sort={ariaSort(column.property.id)}')
    expect(table).toContain('view.config.sorts.find((s) => s.propertyId === propertyId)')
    expect(table).toContain("sort.direction === 'asc' ? 'ascending' : 'descending'")
  })

  it('keeps one Tab stop in the grid and moves focus with the arrow keys', () => {
    expect(table).toContain(
      'activeCell?.rowId === row.id && activeCell.propertyId === p.id ? 0 : -1',
    )
    expect(table).toContain('onKeyDown={onGridKeyDown}')
    expect(table).toContain('ArrowUp')
    expect(table).toContain('ArrowDown')
    expect(table).toContain('ArrowLeft')
    expect(table).toContain('ArrowRight')
  })

  it('leaves arrow keys to text editors and to the fill handle', () => {
    expect(table).toContain(
      'target.closest(\'textarea, select, input:not([type="checkbox"]):not([type="radio"])\')',
    )
    expect(table).toContain('[data-testid="fill-handle"]')
    // Focus moves, so the browser must not also scroll the table.
    expect(table).toContain('e.preventDefault()')
  })
})

it('Tab and Shift+Tab cross property boundaries (DBS-325 rule 1)', () => {
  const rows = ['r1', 'r2']
  const columns = ['a', 'b', 'c']
  expect(tabGridCell(rows, columns, { rowId: 'r1', propertyId: 'b' })).toEqual({
    rowId: 'r1',
    propertyId: 'c',
  })
  // The last column of a row continues on the first column of the next row.
  expect(tabGridCell(rows, columns, { rowId: 'r1', propertyId: 'c' })).toEqual({
    rowId: 'r2',
    propertyId: 'a',
  })
  // Shift+Tab from the first column goes back to the last column of the row above.
  expect(tabGridCell(rows, columns, { rowId: 'r2', propertyId: 'a' }, true)).toEqual({
    rowId: 'r1',
    propertyId: 'c',
  })
  // The grid holds at both ends rather than wrapping around.
  expect(tabGridCell(rows, columns, { rowId: 'r2', propertyId: 'c' })).toBeNull()
  expect(tabGridCell(rows, columns, { rowId: 'r1', propertyId: 'a' }, true)).toBeNull()
})
