import { describe, expect, it } from 'vitest'
import { exportRows, groupByPart } from '../src/chunks/highlights'
import type { PartRange } from '../src/chunks/split'

const parts: PartRange[] = [
  { id: 'A', name: 'A', start: 1, end: 30 },
  { id: 'B', name: 'B', start: 31, end: 70 },
  { id: 'C', name: 'C', start: 71, end: 100 },
]

describe('part level highlights view (18.61 TKN-006)', () => {
  it('groups by the part the page falls in, with counts', () => {
    const groups = groupByPart(parts, [
      { id: 'h1', page: 5 },
      { id: 'h2', page: 40 },
      { id: 'h3', page: 45 },
    ])
    expect(groups.map((group) => [group.partId, group.count])).toEqual([
      ['A', 1],
      ['B', 2],
      ['C', 0],
    ])
  })

  it('keeps a highlight on a page no part covers instead of dropping it', () => {
    const withGap: PartRange[] = [parts[0]!, { ...parts[1]!, end: 60 }, parts[2]!]
    const groups = groupByPart(withGap, [{ id: 'h1', page: 65 }])
    expect(groups.at(-1)).toEqual({ partId: null, name: null, count: 1, ids: ['h1'] })
  })

  it('filters to one part', () => {
    const groups = groupByPart(
      parts,
      [
        { id: 'h1', page: 5 },
        { id: 'h2', page: 40 },
      ],
      { filterPartId: 'B' },
    )
    expect(groups.map((group) => group.partId)).toEqual(['B'])
  })

  it('exports rows in page order with the part name, including the uncovered ones', () => {
    const rows = exportRows(parts, [
      { id: 'h3', page: 45 },
      { id: 'h1', page: 5 },
      { id: 'h9', page: 200 },
    ])
    expect(rows).toEqual([
      { part: 'A', page: 5, id: 'h1' },
      { part: 'B', page: 45, id: 'h3' },
      { part: '', page: 200, id: 'h9' },
    ])
  })
})
