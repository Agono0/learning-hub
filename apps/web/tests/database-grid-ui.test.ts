/** DBS-228: request building for grid paste and fill. */
import { expect, it } from 'vitest'
import { fillBody, gridIssuesCsv, isRangePaste, pasteBody } from '@/lib/database-grid-ui'

const rows = ['r1', 'r2', 'r3', 'r4']
const cols = ['title', 'qty', 'note']

it('treats only tabs and several lines as a range paste', () => {
  expect(isRangePaste('plain text')).toBe(false)
  expect(isRangePaste('one line\n')).toBe(false)
  expect(isRangePaste('a\tb')).toBe(true)
  expect(isRangePaste('a\nb')).toBe(true)
})
it('starts a paste at the anchor and only sends the rows it needs', () => {
  const body = pasteBody('x\ty\nz\tw', { rowId: 'r2', propertyId: 'qty' }, rows, cols)
  expect(body).toEqual({
    op: 'paste',
    text: 'x\ty\nz\tw',
    rowIds: ['r2', 'r3'],
    propertyIds: ['qty', 'note'],
  })
  expect(pasteBody('a\tb', { rowId: 'gone', propertyId: 'qty' }, rows, cols)).toBeNull()
})
it('builds a fill down, a fill across, and nothing for a backward drag', () => {
  const a = { rowId: 'r1', propertyId: 'qty' }
  expect(fillBody(a, { rowId: 'r3', propertyId: 'qty' }, rows, cols, true)).toEqual({
    op: 'fill',
    direction: 'down',
    rowIds: ['r1', 'r2', 'r3'],
    propertyIds: ['qty'],
    series: true,
  })
  expect(fillBody(a, { rowId: 'r1', propertyId: 'note' }, rows, cols, false)).toEqual({
    op: 'fill',
    direction: 'right',
    rowIds: ['r1'],
    propertyIds: ['qty', 'note'],
    series: false,
  })
  expect(fillBody(a, { rowId: 'r1', propertyId: 'title' }, rows, cols, false)).toBeNull()
})
it('writes the unread cells as CSV with quoted values', () => {
  const csv = gridIssuesCsv([
    { row: 2, column: 1, raw: 'a,"b"', propertyId: 'p', reason: 'bad_number' },
  ])
  expect(csv).toContain('row,column,value,reason')
  expect(csv).toContain('2,1,"a,""b""",bad_number')
})
