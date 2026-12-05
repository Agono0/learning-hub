/**
 * Tables in documents (MTH-003): copying a table out as text or CSV, the row-by-row view on a
 * narrow screen, and the size at which a table is called large.
 */
import { describe, expect, it } from 'vitest'
import {
  ROW_MODE_MAX_WIDTH,
  csvCell,
  isLargeGrid,
  offersRowMode,
  rowAsLines,
  rowsAsBlocks,
  toCsv,
  toTabSeparated,
} from '../src/reading/tables'

const grid = {
  header: ['Name', 'Age', 'City'],
  rows: [
    ['Ann', '31', 'Cairo'],
    ['Bo', '4', 'Giza, Egypt'],
  ],
}

describe('copy as text', () => {
  it('is tab separated rows, header first', () => {
    expect(toTabSeparated(grid)).toBe('Name\tAge\tCity\nAnn\t31\tCairo\nBo\t4\tGiza, Egypt')
  })
})

describe('copy as CSV', () => {
  it('quotes a cell that holds a comma', () => {
    expect(toCsv(grid)).toContain('"Giza, Egypt"')
    expect(toCsv(grid).split('\r\n')[0]).toBe('Name,Age,City')
  })

  it('doubles an inner quote', () => {
    expect(csvCell('he said "hi"')).toBe('"he said ""hi"""')
  })

  it('guards a cell that would read as a formula', () => {
    expect(csvCell('=1+1')).toBe("'=1+1")
    expect(csvCell('+20')).toBe("'+20")
    expect(csvCell('-3')).toBe("'-3")
    expect(csvCell('@user')).toBe("'@user")
    // A guarded cell that also needs quoting gets both.
    expect(csvCell('=SUM(A1,"B2")')).toBe('"\'=SUM(A1,""B2"")"')
  })

  it('leaves a plain cell alone', () => {
    expect(csvCell('Ann')).toBe('Ann')
    expect(csvCell('31')).toBe('31')
  })

  it('keeps a newline inside a cell quoted', () => {
    expect(csvCell('line one\nline two')).toBe('"line one\nline two"')
  })
})

describe('the row-by-row view', () => {
  it('is offered on a phone for a table of more than three columns', () => {
    expect(offersRowMode(5, 360)).toBe(true)
    expect(offersRowMode(4, ROW_MODE_MAX_WIDTH - 1)).toBe(true)
  })

  it('is not offered for a narrow table or a wide screen', () => {
    expect(offersRowMode(3, 360)).toBe(false)
    expect(offersRowMode(5, ROW_MODE_MAX_WIDTH)).toBe(false)
    expect(offersRowMode(5, 1280)).toBe(false)
  })

  it('turns a row into Header: value lines', () => {
    expect(rowAsLines(['Name', 'Age'], ['Ann', '31'])).toEqual(['Name: Ann', 'Age: 31'])
    expect(rowsAsBlocks(grid)).toEqual([
      ['Name: Ann', 'Age: 31', 'City: Cairo'],
      ['Name: Bo', 'Age: 4', 'City: Giza, Egypt'],
    ])
  })
})

describe('a large table', () => {
  it('is past 50 rows or 12 columns', () => {
    expect(isLargeGrid({ header: ['a'], rows: Array.from({ length: 50 }, () => ['x']) })).toBe(
      false,
    )
    expect(isLargeGrid({ header: ['a'], rows: Array.from({ length: 51 }, () => ['x']) })).toBe(true)
    expect(
      isLargeGrid({ header: Array.from({ length: 13 }, (_, i) => `c${i}`), rows: [['x']] }),
    ).toBe(true)
  })
})
