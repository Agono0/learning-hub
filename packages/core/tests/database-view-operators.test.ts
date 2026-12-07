import { describe, expect, it } from 'vitest'
import {
  addProperty,
  addRow,
  aggregate,
  canonicalOperator,
  computeRollupTable,
  createDatabase,
  defaultViewConfig,
  layoutDefaults,
  localLookup,
  matchesFilter,
  normalizeAr,
  operatorsFor,
  queryDatabase,
  relationLabels,
  setCell,
  sortRows,
  validateFilter,
  validateView,
  type DatabaseState,
  type DatabaseView,
  type FilterCondition,
} from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
const CLOCK = {
  now: Date.parse('2026-12-01T09:00:00Z'),
  timeZone: 'UTC',
  weekStart: 'monday' as const,
  locale: 'en',
}

function seed(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Tasks',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, {
    id: id(6),
    name: 'Status',
    type: 'select',
    config: {
      options: [
        { id: 'todo', label: 'To do', color: 'slate' },
        { id: 'doing', label: 'Doing', color: 'amber' },
        { id: 'done', label: 'Done', color: 'green' },
      ],
    },
  })
  s = addProperty(s, { id: id(7), name: 'Score', type: 'number' })
  s = addProperty(s, { id: id(8), name: 'Due', type: 'date' })
  s = addProperty(s, {
    id: id(9),
    name: 'Tags',
    type: 'multi_select',
    config: {
      options: [
        { id: 'a', label: 'A', color: 'slate' },
        { id: 'b', label: 'B', color: 'slate' },
      ],
    },
  })
  s = addRow(s, { id: id(20), pageId: id(30), title: 'Write the spec' }, 1)
  s = addRow(s, { id: id(21), pageId: id(31), title: 'أحمد يكتب' }, 2)
  s = addRow(s, { id: id(22), pageId: id(32), title: 'Ship it' }, 3)
  s = setCell(s, id(20), id(6), 'doing', 4)
  s = setCell(s, id(20), id(7), 5, 5)
  s = setCell(s, id(20), id(8), { start: '2026-12-03', hasTime: false }, 6)
  s = setCell(s, id(20), id(9), ['a', 'b'], 7)
  s = setCell(s, id(21), id(7), 12, 8)
  s = setCell(s, id(21), id(8), { start: '2026-12-20', hasTime: false }, 9)
  return s
}

function view(state: DatabaseState, patch: Partial<DatabaseView['config']> = {}): DatabaseView {
  const base = state.views[0]!
  return {
    ...base,
    config: { ...defaultViewConfig(state.properties.map((p) => p.id)), ...base.config, ...patch },
  }
}

function rowIds(state: DatabaseState, filter: FilterCondition): string[] {
  return state.rows.filter((r) => matchesFilter(state, r, filter, CLOCK)).map((r) => r.title)
}

describe('filter operator registry', () => {
  it('canonicalizes legacy ids so saved views keep working', () => {
    expect(canonicalOperator('text', 'contains')).toBe('text.contains')
    expect(canonicalOperator('select', 'eq')).toBe('select.is')
    expect(canonicalOperator('multi_select', 'any')).toBe('multi_select.contains_any')
    expect(canonicalOperator('number', 'empty')).toBe('number.is_empty')
  })

  it('matches text with folding and per-clause case sensitivity', () => {
    const s = seed()
    expect(rowIds(s, { propertyId: id(4), operator: 'text.contains', value: 'SPEC' })).toEqual([
      'Write the spec',
    ])
    expect(
      rowIds(s, {
        propertyId: id(4),
        operator: 'text.contains',
        value: 'SPEC',
        caseSensitive: true,
      }),
    ).toEqual([])
    expect(rowIds(s, { propertyId: id(4), operator: 'text.starts_with', value: 'Ship' })).toEqual([
      'Ship it',
    ])
    expect(rowIds(s, { propertyId: id(4), operator: 'text.ends_with', value: 'spec' })).toEqual([
      'Write the spec',
    ])
  })

  it('folds Arabic variants only when the clause opts in', () => {
    const s = seed()
    expect(normalizeAr('أَحْمَد')).toBe('احمد')
    expect(rowIds(s, { propertyId: id(4), operator: 'text.contains', value: 'احمد' })).toEqual([])
    expect(
      rowIds(s, {
        propertyId: id(4),
        operator: 'text.contains',
        value: 'احمد',
        arabicLoose: true,
      }),
    ).toEqual(['أحمد يكتب'])
  })

  it('never matches empty cells with a value operator', () => {
    const s = seed()
    expect(rowIds(s, { propertyId: id(6), operator: 'select.is_not', value: 'doing' })).toEqual([])
    expect(rowIds(s, { propertyId: id(6), operator: 'select.is_empty' })).toEqual([
      'أحمد يكتب',
      'Ship it',
    ])
  })

  it('supports ranges, sets and counts', () => {
    const s = seed()
    expect(rowIds(s, { propertyId: id(7), operator: 'number.between', min: 4, max: 6 })).toEqual([
      'Write the spec',
    ])
    expect(
      rowIds(s, { propertyId: id(9), operator: 'multi_select.contains_all', value: ['a', 'b'] }),
    ).toEqual(['Write the spec'])
    expect(
      rowIds(s, { propertyId: id(9), operator: 'multi_select.contains_any', value: ['b'] }),
    ).toEqual(['Write the spec'])
  })

  it('compares dates at day granularity and resolves relative windows from the clock', () => {
    const s = seed()
    expect(rowIds(s, { propertyId: id(8), operator: 'date.is', value: '2026-12-03' })).toEqual([
      'Write the spec',
    ])
    expect(rowIds(s, { propertyId: id(8), operator: 'date.within_next', days: 7 })).toEqual([
      'Write the spec',
    ])
    expect(rowIds(s, { propertyId: id(8), operator: 'date.this_month' })).toEqual([
      'Write the spec',
      'أحمد يكتب',
    ])
  })

  it('treats a missing checkbox as unchecked and rejects inverted ranges', () => {
    const s = seed()
    const withFlag = addProperty(s, { id: id(10), name: 'Done', type: 'checkbox' })
    expect(
      rowIds(withFlag, { propertyId: id(10), operator: 'checkbox.is', value: false }),
    ).toHaveLength(3)
    expect(() =>
      validateFilter(withFlag, { propertyId: id(7), operator: 'number.between', min: 9, max: 2 }),
    ).toThrow()
  })

  it('offers computed properties only the operators their result type supports', () => {
    expect(operatorsFor('formula', 'number')).toContain('number.gt')
    expect(operatorsFor('formula', 'number')).toContain('formula.has_error')
    expect(operatorsFor('formula')).not.toContain('number.gt')
    expect(operatorsFor('rollup', 'date')).toContain('date.before')
  })
})

describe('sort engine', () => {
  it('orders select cells by option order and empties last', () => {
    const s = seed()
    const sorted = sortRows(s, s.rows, [{ propertyId: id(6), direction: 'asc' }], CLOCK)
    expect(sorted.map((r) => r.title)).toEqual(['Write the spec', 'أحمد يكتب', 'Ship it'])
  })

  it('puts empties first when the view asks for it', () => {
    const s = seed()
    const sorted = sortRows(s, s.rows, [{ propertyId: id(7), direction: 'desc' }], {
      ...CLOCK,
      emptiesFirst: true,
    })
    expect(sorted.map((r) => r.title)).toEqual(['Ship it', 'أحمد يكتب', 'Write the spec'])
  })

  it('refuses more than eight sorts', () => {
    const s = seed()
    const sorts = Array.from({ length: 9 }, () => ({
      propertyId: id(7),
      direction: 'asc' as const,
    }))
    expect(() => sortRows(s, s.rows, sorts, CLOCK)).toThrow()
  })
})

describe('aggregations and rollups', () => {
  it('distinguishes zero references from an empty sum', () => {
    expect(aggregate('count_all', [], { rows: 0 }).value).toBe(0)
    expect(aggregate('sum', [], { rows: 0 }).value).toBeNull()
    expect(aggregate('sum', [0, 2], { rows: 2 }).value).toBe(2)
    expect(aggregate('median', [1, 2, 3, 4], { rows: 4 }).value).toBe(2.5)
    expect(aggregate('percent_not_empty', [], { rows: 0 }).value).toBeNull()
  })

  it('rolls up related rows and counts dangling references', () => {
    const s = seed()
    let state = addProperty(s, {
      id: id(11),
      name: 'Depends on',
      type: 'relation',
      config: { relationId: id(1), cardinality: 'many' },
    })
    state = setCell(state, id(22), id(11), [id(20), id(21), id(99)], 10)
    state = addProperty(state, {
      id: id(12),
      name: 'Total score',
      type: 'rollup',
      config: { relationId: id(11), targetPropertyId: id(7), aggregation: 'sum' },
    })
    state = addProperty(state, {
      id: id(13),
      name: 'Links',
      type: 'rollup',
      config: { relationId: id(11), aggregation: 'count_all' },
    })
    const table = computeRollupTable(state, state.rows, localLookup(state))
    expect(table.values.get(`${id(22)}:${id(12)}`)).toBe(17)
    // Three references, one of them dangling: count_all counts references (DBS-150 rule 1).
    expect(table.values.get(`${id(22)}:${id(13)}`)).toBe(3)
  })
})

describe('relation display', () => {
  it('labels relation cells and marks a dangling reference', () => {
    const titles = new Map([[id(20), 'Write the spec']])
    expect(relationLabels([id(20), id(99)], titles)).toEqual([
      { id: id(20), label: 'Write the spec', missing: false },
      { id: id(99), label: '', missing: true },
    ])
  })
})

describe('view types', () => {
  it('accepts gallery, feed and form layouts with their presentations', () => {
    const s = seed()
    for (const layout of ['gallery', 'feed', 'form'] as const) {
      const config = layoutDefaults(s, layout, defaultViewConfig(s.properties.map((p) => p.id)))
      expect(() => validateView(s, { ...view(s), layout, config })).not.toThrow()
    }
  })

  it('orders a feed newest first when the view has no sorts', () => {
    const s = seed()
    const result = queryDatabase(s, {
      ...view(s, { feed: { datePropertyId: id(8), showPropertyIds: [], order: 'newest' } }),
      layout: 'feed',
    })
    expect(result.rows.map((r) => r.title)).toEqual(['أحمد يكتب', 'Write the spec', 'Ship it'])
  })

  it('filters a numeric formula property through the computed context', () => {
    const s = addProperty(seed(), {
      id: id(14),
      name: 'Double',
      type: 'formula',
      config: { formula: 'prop("Score") * 2' },
    })
    const result = queryDatabase(
      s,
      view(s, {
        filter: { op: 'and', items: [{ propertyId: id(14), operator: 'number.gt', value: 20 }] },
      }),
      { now: CLOCK.now },
    )
    expect(result.rows.map((r) => r.title)).toEqual(['أحمد يكتب'])
  })
})

describe('date.overlaps (DBS-115)', () => {
  function ranged(): DatabaseState {
    let s = createDatabase({
      id: id(1),
      workspaceId: id(2),
      pageId: id(3),
      title: 'Matrix',
      titlePropertyId: id(4),
      viewId: id(5),
    })
    s = addProperty(s, { id: id(8), name: 'Span', type: 'date' })
    s = addRow(s, { id: id(20), pageId: id(30), title: 'Starts before' }, 1)
    s = addRow(s, { id: id(21), pageId: id(31), title: 'Inside' }, 2)
    s = addRow(s, { id: id(22), pageId: id(32), title: 'After' }, 3)
    s = addRow(s, { id: id(23), pageId: id(33), title: 'Open end' }, 4)
    s = setCell(s, id(20), id(8), { start: '2026-11-20', end: '2026-12-05', hasTime: false }, 6)
    s = setCell(s, id(21), id(8), { start: '2026-12-10', end: '2026-12-12', hasTime: false }, 7)
    s = setCell(s, id(22), id(8), { start: '2027-01-04', end: '2027-01-06', hasTime: false }, 8)
    s = setCell(s, id(23), id(8), { start: '2026-12-25', hasTime: false }, 9)
    return s
  }

  it('matches an earlier-starting row whose range reaches into the operand window', () => {
    const s = ranged()
    // The row starts on 2026-11-20, before the window, and ends on 2026-12-05, so it shares
    // 2026-12-03 and 2026-12-04 with it. Comparing the operand against the row's start day
    // misses it, which is the whole point of the operator.
    expect(
      rowIds(s, {
        propertyId: id(8),
        operator: 'date.overlaps',
        value: '2026-12-03',
        value2: '2026-12-04',
      }),
    ).toEqual(['Starts before'])
  })

  it('reads a clause with no second day as a one-day window', () => {
    const s = ranged()
    expect(rowIds(s, { propertyId: id(8), operator: 'date.overlaps', value: '2026-12-11' })).toEqual(
      ['Inside'],
    )
  })

  it('treats a start-only value as that single day', () => {
    const s = ranged()
    expect(rowIds(s, { propertyId: id(8), operator: 'date.overlaps', value: '2026-12-25' })).toEqual(
      ['Open end'],
    )
  })

  // The same ruling, read through every mode. A value with a start and no end is one day, and that is
  // decided once in `rowDayRange`, before the mode switch - so no mode can read the open end as a
  // span to the end of time. Pinned per mode here because the switch is where a future reader would
  // look for the decision: a window after that day matches in none of them.
  for (const mode of ['overlaps', 'starts_within', 'ends_within', 'contains'] as const) {
    it(`reads a start-only value as that single day in ${mode}`, () => {
      const s = ranged()
      expect(
        rowIds(s, { propertyId: id(8), operator: 'date.overlaps', value: '2026-12-25', mode }),
      ).toEqual(['Open end'])
    })

    it(`does not read a start-only value as unbounded in ${mode}`, () => {
      const s = ranged()
      expect(
        rowIds(s, { propertyId: id(8), operator: 'date.overlaps', value: '2026-12-26', mode }),
      ).toEqual([])
    })
  }

  it('refuses to store a range that ends before it starts', () => {
    const s = ranged()
    // The date property's validator refuses the write (packages/core/src/databases/properties.ts),
    // so no row can carry an inverted range for the operator to read.
    expect(() =>
      setCell(s, id(21), id(8), { start: '2026-12-20', end: '2026-12-02', hasTime: false }, 11),
    ).toThrow(/ends before it starts/)
  })

  it('is offered for date properties and refuses a window that ends before it starts', () => {
    const s = ranged()
    expect(operatorsFor('date')).toContain('date.overlaps')
    expect(() =>
      validateFilter(s, {
        propertyId: id(8),
        operator: 'date.overlaps',
        value: '2026-12-04',
        value2: '2026-12-03',
      }),
    ).toThrow(/ends before it starts/)
  })
})

describe('date.overlaps modes (DBS-115 rule 1)', () => {
  const WINDOW = { value: '2026-12-10', value2: '2026-12-12' }

  // One row per relation a range can have to the window, so each mode's matrix reads as a column of
  // this table. The window is 2026-12-10 to 2026-12-12 and both its ends are inclusive.
  const RANGES: [string, string, string][] = [
    ['Ends before', '2026-12-01', '2026-12-05'],
    ['Touches the start', '2026-12-05', '2026-12-10'],
    ['Overlaps the start', '2026-12-05', '2026-12-11'],
    ['Starts on the first day', '2026-12-10', '2026-12-11'],
    ['Equal to the window', '2026-12-10', '2026-12-12'],
    ['Ends on the last day', '2026-12-11', '2026-12-12'],
    ['Overlaps the end', '2026-12-11', '2026-12-20'],
    ['Touches the end', '2026-12-12', '2026-12-20'],
    ['Starts after', '2026-12-13', '2026-12-20'],
    ['Contains the window', '2026-12-05', '2026-12-20'],
  ]

  function matrix(): DatabaseState {
    let s = createDatabase({
      id: id(1),
      workspaceId: id(2),
      pageId: id(3),
      title: 'Matrix',
      titlePropertyId: id(4),
      viewId: id(5),
    })
    s = addProperty(s, { id: id(8), name: 'Span', type: 'date' })
    RANGES.forEach(([title, start, end], i) => {
      s = addRow(s, { id: id(20 + i), pageId: id(60 + i), title }, i + 1)
      s = setCell(s, id(20 + i), id(8), { start, end, hasTime: false }, i + 20)
    })
    return s
  }

  const titles = (mode?: 'overlaps' | 'starts_within' | 'ends_within' | 'contains') =>
    rowIds(matrix(), { propertyId: id(8), operator: 'date.overlaps', ...WINDOW, mode })

  it('overlaps matches every range that shares a day with the window', () => {
    expect(titles()).toEqual([
      'Touches the start',
      'Overlaps the start',
      'Starts on the first day',
      'Equal to the window',
      'Ends on the last day',
      'Overlaps the end',
      'Touches the end',
      'Contains the window',
    ])
    // Omitted mode is the same clause as `overlaps`, so a filter saved before the modes existed
    // matches exactly as it did.
    expect(titles('overlaps')).toEqual(titles())
  })

  it('starts_within matches a range whose start is inside the window, both ends inclusive', () => {
    expect(titles('starts_within')).toEqual([
      'Starts on the first day',
      'Equal to the window',
      'Ends on the last day',
      'Overlaps the end',
      'Touches the end',
    ])
  })

  it('ends_within matches a range whose end is inside the window, both ends inclusive', () => {
    expect(titles('ends_within')).toEqual([
      'Touches the start',
      'Overlaps the start',
      'Starts on the first day',
      'Equal to the window',
      'Ends on the last day',
    ])
  })

  it('contains matches a range that covers the whole window, the window itself included', () => {
    expect(titles('contains')).toEqual(['Equal to the window', 'Contains the window'])
  })

  it('refuses a mode it does not know rather than matching nothing', () => {
    const s = matrix()
    expect(() =>
      rowIds(s, {
        propertyId: id(8),
        operator: 'date.overlaps',
        ...WINDOW,
        mode: 'touches',
      } as unknown as FilterCondition),
    ).toThrow(/how the range relates to the window/)
  })
})
