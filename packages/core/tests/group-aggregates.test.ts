import { describe, expect, it } from 'vitest'
import {
  ROLLUP_AGGREGATIONS,
  addProperty,
  addRow,
  aggregate,
  computeGroupAggregates,
  createDatabase,
  groupAggregateSpecs,
  type DatabaseState,
  type RollupAggregation,
} from '../src/databases/index'

// Golden tests for DBS-147. The entry's acceptance list is the test list: registry reuse, filtered
// rows only, and the per-view cap.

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
  s = addProperty(s, { id: id(6), name: 'Score', type: 'number' })
  s = addProperty(s, {
    id: id(7),
    name: 'Status',
    type: 'select',
    config: {
      options: [
        { id: 'a', label: 'A', color: 'blue' },
        { id: 'b', label: 'B', color: 'red' },
      ],
    },
  })
  const rows: [number, string, number | null][] = [
    [10, 'a', 3],
    [11, 'a', 5],
    [12, 'b', 10],
    [13, 'a', null],
  ]
  for (const [n, status, score] of rows)
    s = addRow(
      s,
      {
        id: id(n),
        pageId: id(n + 100),
        title: `Row ${n}`,
        values: { [id(7)]: status, ...(score === null ? {} : { [id(6)]: score }) },
      },
      n,
    )
  return s
}

const groups = [
  { key: 'a', rowIds: [id(10), id(11), id(13)] },
  { key: 'b', rowIds: [id(12)] },
  { key: null, rowIds: [] },
]

describe('group aggregates reuse the column aggregation registry (rule 1)', () => {
  it('produces the same value the footer aggregate produces for every registry entry', () => {
    const s = seed()
    const rows = s.rows.filter((r) => r.values[id(7)] === 'a')
    const specs = ROLLUP_AGGREGATIONS.map((aggregation) => ({ propertyId: id(6), aggregation }))
    const chips = computeGroupAggregates(s, [{ key: 'a', rowIds: rows.map((r) => r.id) }], specs)
    const property = s.properties.find((p) => p.id === id(6))!
    const values = rows.map((row) => row.values[id(6)] ?? null)
    expect(chips[0]!.chips).toHaveLength(ROLLUP_AGGREGATIONS.length)
    for (const [index, aggregation] of ROLLUP_AGGREGATIONS.entries()) {
      const expected = aggregate(aggregation, values, { property, rows: rows.length })
      expect(chips[0]!.chips[index]!.value).toEqual(expected.value)
      expect(chips[0]!.chips[index]!.aggregation).toBe(aggregation)
    }
  })
})

describe('aggregates compute over the rows the query kept (rule 2)', () => {
  it('sums only the rows in the group, skipping empties rather than counting them as zero', () => {
    const s = seed()
    const [a, b] = computeGroupAggregates(s, groups, [
      { propertyId: id(6), aggregation: 'sum' },
      { propertyId: id(6), aggregation: 'count_values' },
    ])
    expect(a!.chips[0]!.value).toBe(8)
    expect(a!.chips[1]!.value).toBe(2)
    expect(b!.chips[0]!.value).toBe(10)
    expect(b!.chips[1]!.value).toBe(1)
  })

  it('leaves a group with no values empty rather than zero', () => {
    const s = seed()
    const [empty] = computeGroupAggregates(
      s,
      [{ key: 'a', rowIds: [] }],
      [{ propertyId: id(6), aggregation: 'sum' }],
    )
    expect(empty!.chips[0]!.value).toBeNull()
  })

  it('skips rows that were deleted after the group was built', () => {
    const s = seed()
    const [a] = computeGroupAggregates(
      s,
      [{ key: 'a', rowIds: [id(10), id(99)] }],
      [{ propertyId: id(6), aggregation: 'sum' }],
    )
    expect(a!.chips[0]!.value).toBe(3)
  })
})

describe('the "no value" group has no chips (rule 4)', () => {
  it('returns an empty chip list for the null key', () => {
    const s = seed()
    const out = computeGroupAggregates(s, groups, [{ propertyId: id(6), aggregation: 'sum' }])
    expect(out.map((g) => g.key)).toEqual(['a', 'b', null])
    expect(out[2]!.chips).toEqual([])
  })
})

describe('the per-view cap and the specs a view can ask for (rule 5)', () => {
  it('keeps at most six distinct specs', () => {
    const s = seed()
    const specs = groupAggregateSpecs(s, {
      groupAggregates: [
        { propertyId: id(6), aggregation: 'sum' },
        { propertyId: id(6), aggregation: 'mean' },
        { propertyId: id(6), aggregation: 'min' },
        { propertyId: id(6), aggregation: 'max' },
        { propertyId: id(6), aggregation: 'count_all' },
        { propertyId: id(6), aggregation: 'median' },
        { propertyId: id(6), aggregation: 'range' },
      ],
    })
    expect(specs).toHaveLength(6)
    expect(specs.map((s) => s.aggregation)).not.toContain('range')
  })

  it('drops duplicates, deleted properties and aggregations that do not fit the type', () => {
    const s = seed()
    const specs = groupAggregateSpecs(s, {
      groupAggregates: [
        { propertyId: id(6), aggregation: 'sum' },
        { propertyId: id(6), aggregation: 'sum' },
        { propertyId: id(99), aggregation: 'sum' },
        { propertyId: id(7), aggregation: 'percent_checked' },
        { propertyId: id(7), aggregation: 'count_all' },
      ],
    })
    expect(specs).toEqual([
      { propertyId: id(6), aggregation: 'sum' },
      { propertyId: id(7), aggregation: 'count_all' },
    ])
  })

  it('reads a stored property from the row, not from the computed-cell callback', () => {
    const s = seed()
    const values: Record<string, number> = { [id(10)]: 4, [id(11)]: 6 }
    const out = computeGroupAggregates(
      s,
      [{ key: 'a', rowIds: [id(10), id(11)] }],
      [
        { propertyId: id(6), aggregation: 'sum' } as {
          propertyId: string
          aggregation: RollupAggregation
        },
      ],
      (rowId) => values[rowId] ?? null,
    )
    expect(out[0]!.chips[0]!.value).toBe(8)
  })
})
