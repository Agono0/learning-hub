/**
 * PRM-036 rules 2, 3, 4 and 6: what a reader sees when their set is smaller than the owner's.
 */
import { describe, expect, it } from 'vitest'
import {
  columnIsPartial,
  RESTRICTED_INPUT,
  scopedAggregate,
  scopedFormulaError,
  scopedRows,
} from '@learning-hub/core/access/aggregate-scope'

describe('an aggregate over the reader’s rows', () => {
  it('is exact when nothing was withheld, and says so', () => {
    const result = scopedAggregate({
      kind: 'sum',
      visibleValues: [10, 20],
      visibleRows: 2,
      hiddenReferences: false,
    })
    expect(result).toEqual({ value: 30, bad: 0, partial: false })
  })

  it('marks a total partial when a row was withheld, and shows only the reader’s total', () => {
    const result = scopedAggregate({
      kind: 'sum',
      visibleValues: [10, 20],
      visibleRows: 2,
      hiddenReferences: true,
    })
    // The owner's total would be 30 + whatever the hidden row holds; the reader never sees it.
    expect(result.value).toBe(30)
    expect(result.partial).toBe(true)
  })

  it('a count is the reader’s count, never the owner’s total (rule 4)', () => {
    const result = scopedAggregate({
      kind: 'count_all',
      visibleValues: [],
      visibleRows: 3,
      hiddenReferences: true,
    })
    expect(result.value).toBe(3)
    expect(result.partial).toBe(true)
  })

  it('a mean divides by the reader’s row count, not the owner’s (rule 6)', () => {
    const result = scopedAggregate({
      kind: 'mean',
      visibleValues: [10, 20],
      visibleRows: 2,
      hiddenReferences: true,
    })
    expect(result.value).toBe(15)
    expect(result.partial).toBe(true)
  })

  it('a percentage uses the reader’s denominator', () => {
    const result = scopedAggregate({
      kind: 'percent_checked',
      visibleValues: [true, false],
      visibleRows: 2,
      hiddenReferences: true,
    })
    expect(result.value).toBe(50)
    expect(result.partial).toBe(true)
  })

  it('never carries a number of hidden rows anywhere in its result', () => {
    const result = scopedAggregate({
      kind: 'sum',
      visibleValues: [1],
      visibleRows: 1,
      hiddenReferences: true,
    })
    expect(Object.keys(result).sort()).toEqual(['bad', 'partial', 'value'])
  })
})

describe('a formula that reads a hidden row', () => {
  it('is an error state, not zero (rule 3)', () => {
    expect(scopedFormulaError({ hiddenReferences: true })).toBe(RESTRICTED_INPUT)
    expect(scopedFormulaError({ hiddenReferences: false })).toBeNull()
  })
})

describe('sorting by a partial column', () => {
  it('marks the column when any cell in it is partial (rule 5)', () => {
    expect(columnIsPartial([false, false])).toBe(false)
    expect(columnIsPartial([false, true])).toBe(true)
  })
})

describe('splitting rows for a reader', () => {
  it('keeps the visible rows in order and reports only that something was withheld', () => {
    const rows = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
    const split = scopedRows(rows, (row) => row.id !== 'b')
    expect(split.visible.map((r) => r.id)).toEqual(['a', 'c'])
    expect(split.hidden).toBe(true)
    expect(Object.keys(split).sort()).toEqual(['hidden', 'visible'])
  })
})
