import { describe, expect, it } from 'vitest'
import {
  groupedGridRows,
  groupedRowIds,
  groupId,
  type DatabaseRow,
  type QueryResult,
} from '../src/databases/index'

/**
 * DBS-331: a grouped table shows group headers with their rows underneath, and
 * a collapsed group keeps its header only.
 */

const row = (id: string): DatabaseRow =>
  ({ id, pageId: id, title: id, values: {} }) as unknown as DatabaseRow

const result = {
  rows: [row('r1'), row('r2'), row('r3')],
  groups: [
    { key: 'a', label: 'Reading', rowIds: ['r1', 'r2'] },
    { key: 'b', label: 'Done', rowIds: ['r3'] },
    { key: null, label: 'No value', rowIds: [] },
  ],
  total: 3,
  nextOffset: null,
} as unknown as QueryResult

describe('grouped grid layout', () => {
  it('puts each group header above its rows, in the view order', () => {
    expect(
      groupedGridRows(result).map((i) => (i.kind === 'group' ? `#${i.label}` : i.row.id)),
    ).toEqual(['#Reading', 'r1', 'r2', '#Done', 'r3', '#No value'])
  })

  it('keeps a collapsed header and hides its rows', () => {
    expect(
      groupedGridRows(result, [groupId('a')]).map((i) =>
        i.kind === 'group' ? `#${i.label}` : i.row.id,
      ),
    ).toEqual(['#Reading', '#Done', 'r3', '#No value'])
    expect(groupedRowIds(result, ['a'])).toEqual(['r3'])
  })

  it('counts the rows a header stands for, not the rows it shows', () => {
    const first = groupedGridRows(result, ['a'])[0]
    expect(first.kind === 'group' && first.count).toBe(2)
  })

  it('skips a row the result no longer holds', () => {
    const stale = {
      ...result,
      rows: [row('r1')],
    } as unknown as QueryResult
    expect(groupedRowIds(stale)).toEqual(['r1'])
  })

  it('names the no-value group without colliding with an empty key', () => {
    expect(groupId(null)).toBe('')
    expect(groupId('a')).toBe('a')
  })
})
