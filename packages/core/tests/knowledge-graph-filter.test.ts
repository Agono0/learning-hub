/**
 * Graph filter model, groups and time filter tests (spec 05.22 KNW-360, KNW-361, KNW-366).
 */
import { describe, expect, it } from 'vitest'
import {
  applyFilter,
  assignGroups,
  FILTER_CONDITION_CAP,
  filterEdges,
  GRAPH_GROUP_CAP,
  GRAPH_GROUP_COLORS,
  matchCondition,
  parseDurationMs,
  validateFilter,
  validateGroups,
  type GraphNodeFacts,
} from '../src/knowledge-graph/filter'
import {
  parseTimePeriod,
  periodRange,
  recencyBucket,
  withinPeriod,
} from '../src/knowledge-graph/time-filter'

const NOW = Date.parse('2026-12-01T12:00:00.000Z')

function facts(partial: Partial<GraphNodeFacts> & { id: string }): GraphNodeFacts {
  return {
    title: partial.id,
    degree: 0,
    tags: [],
    createdAt: null,
    updatedAt: null,
    ...partial,
  }
}

const NODES: GraphNodeFacts[] = [
  facts({
    id: 'a',
    title: 'Alpha notes',
    degree: 5,
    tags: ['math', 'review'],
    createdAt: '2026-11-30T10:00:00Z',
    updatedAt: '2026-12-01T11:00:00Z',
  }),
  facts({
    id: 'b',
    title: 'Beta التعليم',
    degree: 1,
    tags: ['Science'],
    createdAt: '2026-10-01T10:00:00Z',
    updatedAt: '2026-11-20T10:00:00Z',
  }),
  facts({
    id: 'c',
    title: 'Gamma',
    degree: 0,
    tags: [],
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-02T00:00:00Z',
  }),
]

describe('validateFilter (KNW-360)', () => {
  it('accepts an empty filter and defaults combine to all', () => {
    const v = validateFilter({ conditions: [] })
    expect(v).toEqual({ ok: true, filter: { combine: 'all', conditions: [] } })
  })

  it('rejects more than 12 conditions (rule 4)', () => {
    const conditions = Array.from({ length: FILTER_CONDITION_CAP + 1 }, () => ({
      field: 'title',
      operator: 'contains',
      value: 'x',
    }))
    const v = validateFilter({ combine: 'all', conditions })
    expect(v.ok).toBe(false)
    if (!v.ok) expect(v.errors[0].reason).toBe('too-many-conditions')
  })

  it('rejects a bad combine, unknown field, wrong operator and empty value', () => {
    expect(validateFilter({ combine: 'xor', conditions: [] }).ok).toBe(false)
    expect(
      validateFilter({ conditions: [{ field: 'owner', operator: 'contains', value: 'x' }] }).ok,
    ).toBe(false)
    expect(
      validateFilter({ conditions: [{ field: 'title', operator: 'atLeast', value: 'x' }] }).ok,
    ).toBe(false)
    expect(
      validateFilter({ conditions: [{ field: 'title', operator: 'contains', value: ' ' }] }).ok,
    ).toBe(false)
    expect(
      validateFilter({ conditions: [{ field: 'created', operator: 'withinLast', value: 'soon' }] })
        .ok,
    ).toBe(false)
    expect(
      validateFilter({ conditions: [{ field: 'linkCount', operator: 'atLeast', value: 'many' }] })
        .ok,
    ).toBe(false)
    expect(
      validateFilter({ conditions: [{ field: 'property', operator: 'equals', value: 'x' }] }).ok,
    ).toBe(false)
  })

  it('parses durations', () => {
    expect(parseDurationMs('24h')).toBe(86_400_000)
    expect(parseDurationMs('7d')).toBe(604_800_000)
    expect(parseDurationMs('soon')).toBeNull()
  })
})

describe('matchCondition / applyFilter (KNW-360)', () => {
  it('matches title contains with Arabic normalization (ARB-001)', () => {
    const c = { field: 'title', operator: 'contains', value: 'تعليم' } as const
    expect(matchCondition(NODES[1], c, NOW)).toBe(true)
    expect(matchCondition(NODES[0], c, NOW)).toBe(false)
  })

  it('matches tags case and mark insensitively', () => {
    const c = { field: 'tag', operator: 'equals', value: 'science' } as const
    expect(matchCondition(NODES[1], c, NOW)).toBe(true)
  })

  it('matches link count bounds', () => {
    expect(
      matchCondition(NODES[0], { field: 'linkCount', operator: 'atLeast', value: '3' }, NOW),
    ).toBe(true)
    expect(
      matchCondition(NODES[0], { field: 'linkCount', operator: 'atMost', value: '3' }, NOW),
    ).toBe(false)
  })

  it('matches dates before, after and within last', () => {
    expect(
      matchCondition(NODES[2], { field: 'created', operator: 'before', value: '2026-01-01' }, NOW),
    ).toBe(true)
    expect(
      matchCondition(NODES[0], { field: 'updated', operator: 'after', value: '2026-11-30' }, NOW),
    ).toBe(true)
    expect(
      matchCondition(NODES[0], { field: 'updated', operator: 'withinLast', value: '24h' }, NOW),
    ).toBe(true)
    expect(
      matchCondition(NODES[1], { field: 'updated', operator: 'withinLast', value: '24h' }, NOW),
    ).toBe(false)
  })

  it('matches properties by stored type', () => {
    const n = facts({ id: 'p', properties: { priority: 3, status: 'reading', due: '2026-12-05' } })
    expect(
      matchCondition(
        n,
        { field: 'property', propertyKey: 'priority', operator: 'atLeast', value: '2' },
        NOW,
      ),
    ).toBe(true)
    expect(
      matchCondition(
        n,
        { field: 'property', propertyKey: 'status', operator: 'equals', value: 'Reading' },
        NOW,
      ),
    ).toBe(true)
    expect(
      matchCondition(
        n,
        { field: 'property', propertyKey: 'due', operator: 'after', value: '2026-12-01' },
        NOW,
      ),
    ).toBe(true)
    expect(
      matchCondition(
        n,
        { field: 'property', propertyKey: 'missing', operator: 'equals', value: 'x' },
        NOW,
      ),
    ).toBe(false)
  })

  it('combines with all and with any; empty filter passes everything', () => {
    const all = {
      combine: 'all' as const,
      conditions: [
        { field: 'tag' as const, operator: 'contains' as const, value: 'math' },
        { field: 'linkCount' as const, operator: 'atLeast' as const, value: '3' },
      ],
    }
    expect([...applyFilter(NODES, all, NOW)]).toEqual(['a'])
    const any = {
      combine: 'any' as const,
      conditions: [
        { field: 'tag' as const, operator: 'contains' as const, value: 'math' },
        { field: 'title' as const, operator: 'contains' as const, value: 'gamma' },
      ],
    }
    expect([...applyFilter(NODES, any, NOW)].sort()).toEqual(['a', 'c'])
    expect(applyFilter(NODES, { combine: 'all', conditions: [] }, NOW).size).toBe(3)
  })

  it('keeps edges only when both ends pass; stubs when asked (rule 7)', () => {
    const edges = [
      { from: 'a', to: 'b' },
      { from: 'b', to: 'c' },
      { from: 'a', to: 'c' },
    ]
    const matched = new Set(['a', 'c'])
    expect(filterEdges(edges, matched).edges).toEqual([{ from: 'a', to: 'c' }])
    const withStubs = filterEdges(edges, matched, true)
    expect(withStubs.stubs).toHaveLength(2)
  })
})

describe('groups (KNW-361)', () => {
  const groups = [
    {
      name: 'Hot',
      color: 'red' as const,
      combine: 'all' as const,
      conditions: [{ field: 'linkCount' as const, operator: 'atLeast' as const, value: '3' }],
    },
    {
      name: 'Science',
      color: 'blue' as const,
      combine: 'all' as const,
      conditions: [{ field: 'tag' as const, operator: 'contains' as const, value: 'science' }],
    },
  ]

  it('first matching group wins and the legend counts nodes', () => {
    const a = assignGroups(NODES, groups, NOW)
    expect(a.groupByNode.get('a')).toBe('Hot')
    expect(a.groupByNode.get('b')).toBe('Science')
    expect(a.unmatched).toBe(1)
    expect(a.legend).toEqual([
      { name: 'Hot', color: 'red', code: 'R', count: 1 },
      { name: 'Science', color: 'blue', code: 'B', count: 1 },
    ])
  })

  it('caps at ten groups and rejects unknown colors', () => {
    expect(GRAPH_GROUP_CAP).toBe(10)
    expect(GRAPH_GROUP_COLORS).toHaveLength(10)
    const tooMany = Array.from({ length: 11 }, (_, i) => ({
      name: `g${i}`,
      color: 'red',
      conditions: [],
    }))
    expect(validateGroups(tooMany).ok).toBe(false)
    expect(validateGroups([{ name: 'x', color: 'neon', conditions: [] }]).ok).toBe(false)
  })

  it('pairs every color with a letter code (rule 6)', () => {
    for (const c of GRAPH_GROUP_COLORS) expect(c.code).toMatch(/^[A-Z]$/)
  })
})

describe('time filter (KNW-366)', () => {
  it('parses the fixed period list and custom UTC day ranges', () => {
    expect(parseTimePeriod('24h')).toBe('24h')
    expect(parseTimePeriod('7d')).toBe('7d')
    expect(parseTimePeriod('next week')).toBeNull()
    expect(parseTimePeriod({ custom: { from: '2026-11-01', to: '2026-11-30' } })).toEqual({
      custom: { from: '2026-11-01', to: '2026-11-30' },
    })
    expect(parseTimePeriod({ custom: { from: '2026-11-30', to: '2026-11-01' } })).toBeNull()
  })

  it('covers the period window ending now', () => {
    const { from, to } = periodRange('7d', NOW)
    expect(to).toBe(NOW)
    expect(NOW - from).toBe(7 * 86_400_000)
    expect(withinPeriod('2026-11-30T12:00:00Z', '7d', NOW)).toBe(true)
    expect(withinPeriod('2026-11-20T12:00:00Z', '7d', NOW)).toBe(false)
    expect(withinPeriod(null, '7d', NOW)).toBe(false)
  })

  it('custom ranges are inclusive UTC days', () => {
    const p = { custom: { from: '2026-11-01', to: '2026-11-30' } }
    expect(withinPeriod('2026-11-01T00:00:00Z', p, NOW)).toBe(true)
    expect(withinPeriod('2026-11-30T23:30:00Z', p, NOW)).toBe(true)
    expect(withinPeriod('2026-12-01T00:00:01Z', p, NOW)).toBe(false)
  })

  it('colors recency in four steps from today to older than a year', () => {
    expect(recencyBucket('2026-12-01T11:00:00Z', NOW)).toBe(0)
    expect(recencyBucket('2026-11-28T12:00:00Z', NOW)).toBe(1)
    expect(recencyBucket('2026-06-01T12:00:00Z', NOW)).toBe(2)
    expect(recencyBucket('2024-01-01T00:00:00Z', NOW)).toBe(3)
    expect(recencyBucket(null, NOW)).toBe(3)
  })
})
