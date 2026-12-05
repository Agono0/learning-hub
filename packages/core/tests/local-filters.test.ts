/**
 * Local graph filters (spec 05.47 KNW-602): tag, type and date range combine
 * with and, non-matching notes dim instead of disappearing, the count says how
 * many notes survive, the filter round-trips through the URL, and it resets on
 * a note change unless it is pinned.
 */
import { describe, expect, it } from 'vitest'
import type { GraphNodeFacts } from '../src/knowledge-graph/filter'
import type { LocalGraphView } from '../src/knowledge-graph/local'
import {
  applyLocalGraphFilter,
  EMPTY_LOCAL_FILTER,
  LOCAL_FILTER_TAG_CAP,
  LocalFilterError,
  localFilterActive,
  localFilterAfterNoteChange,
  localFilterConditions,
  localFilterQueryString,
  parseLocalGraphFilter,
} from '../src/knowledge-graph/local-filters'

function facts(partial: Partial<GraphNodeFacts> & { id: string }): GraphNodeFacts {
  return {
    title: partial.id,
    degree: 1,
    tags: [],
    createdAt: null,
    updatedAt: null,
    kind: 'doc',
    ...partial,
  }
}

const FACTS: GraphNodeFacts[] = [
  facts({ id: 'focus', tags: ['math'], updatedAt: '2026-01-15T10:00:00.000Z' }),
  facts({ id: 'n1', tags: ['math', 'algebra'], updatedAt: '2026-01-20T10:00:00.000Z' }),
  facts({ id: 'n2', tags: ['history'], updatedAt: '2025-12-01T10:00:00.000Z' }),
  facts({ id: 'n3', tags: [], kind: 'database', updatedAt: '2026-02-01T10:00:00.000Z' }),
]

const VIEW: LocalGraphView = {
  focusId: 'focus',
  depth: 1,
  direction: 'both',
  nodes: [
    { id: 'focus', title: 'Focus', degree: 3, depth: 0, isFocus: true, hiddenNeighbors: 0 },
    { id: 'n1', title: 'N1', degree: 2, depth: 1, isFocus: false, hiddenNeighbors: 0 },
    { id: 'n2', title: 'N2', degree: 1, depth: 1, isFocus: false, hiddenNeighbors: 0 },
    { id: 'n3', title: 'N3', degree: 1, depth: 1, isFocus: false, hiddenNeighbors: 0 },
  ],
  edges: [
    { from: 'focus', to: 'n1', weight: 1 },
    { from: 'focus', to: 'n2', weight: 1 },
    { from: 'focus', to: 'n3', weight: 1 },
  ],
  capped: false,
  dropped: 0,
  cacheKey: 'ws::focus::1::all',
  notice: null,
}

const problem = (fn: () => unknown): string => {
  try {
    fn()
  } catch (err) {
    if (err instanceof LocalFilterError) return err.problem
    throw err
  }
  throw new Error('expected a LocalFilterError')
}

describe('parseLocalGraphFilter', () => {
  it('reads repeated tag, comma tags and types, and defaults to no filter', () => {
    expect(parseLocalGraphFilter({})).toEqual(EMPTY_LOCAL_FILTER)
    const parsed = parseLocalGraphFilter({
      tag: ['math', 'algebra'],
      tags: 'history, latin',
      type: 'doc',
      from: '2026-01-01',
      to: '2026-01-31',
      pinned: '1',
    })
    expect(parsed.tags).toEqual(['math', 'algebra', 'history', 'latin'])
    expect(parsed.types).toEqual(['doc'])
    expect(parsed.from).toBe('2026-01-01')
    expect(parsed.to).toBe('2026-01-31')
    expect(parsed.pinned).toBe(true)
  })

  it('refuses too many tags, an over-long tag, an unknown type, a bad day and an empty range', () => {
    const many = Array.from({ length: LOCAL_FILTER_TAG_CAP + 1 }, (_, i) => `t${i}`)
    expect(problem(() => parseLocalGraphFilter({ tag: many }))).toBe('too-many-tags')
    expect(problem(() => parseLocalGraphFilter({ tag: 'x'.repeat(65) }))).toBe('bad-tag')
    expect(problem(() => parseLocalGraphFilter({ type: 'canvas' }))).toBe('bad-type')
    expect(problem(() => parseLocalGraphFilter({ from: '31-01-2026' }))).toBe('bad-date')
    expect(problem(() => parseLocalGraphFilter({ from: '2026-02-01', to: '2026-01-01' }))).toBe(
      'empty-range',
    )
  })
})

describe('applyLocalGraphFilter', () => {
  it('combines every selected value with and', () => {
    const filter = parseLocalGraphFilter({ tag: 'math', type: 'doc' })
    const out = applyLocalGraphFilter(VIEW, FACTS, filter)
    expect(out.matched).toEqual(['focus', 'n1'])
    expect(out.matchCount).toBe(2)
  })

  it('dims non-matching notes instead of removing them, and keeps every edge', () => {
    const filter = parseLocalGraphFilter({ type: 'database' })
    const out = applyLocalGraphFilter(VIEW, FACTS, filter)
    expect(out.nodes).toHaveLength(VIEW.nodes.length)
    expect(out.edges).toHaveLength(VIEW.edges.length)
    expect(out.matched).toEqual(['n3'])
    expect(out.nodes.filter((n) => n.dimmed).map((n) => n.id)).toEqual(['n1', 'n2'])
  })

  it('never dims the open note, and counts it only when it passes', () => {
    const filter = parseLocalGraphFilter({ type: 'database' })
    const out = applyLocalGraphFilter(VIEW, FACTS, filter)
    const focus = out.nodes.find((n) => n.id === 'focus')
    expect(focus?.dimmed).toBe(false)
    expect(out.matched).not.toContain('focus')
  })

  it('treats the day range as inclusive at both ends', () => {
    const filter = parseLocalGraphFilter({ from: '2026-01-15', to: '2026-01-20' })
    const out = applyLocalGraphFilter(VIEW, FACTS, filter)
    expect(out.matched).toEqual(['focus', 'n1'])
  })

  it('dims a note with no stored facts under a narrowing filter', () => {
    const filter = parseLocalGraphFilter({ tag: 'math' })
    const out = applyLocalGraphFilter(VIEW, [FACTS[0] as GraphNodeFacts], filter)
    expect(out.matched).toEqual(['focus'])
    expect(out.nodes.find((n) => n.id === 'n1')?.dimmed).toBe(true)
  })
})

describe('url state and reset', () => {
  it('round-trips through the query string in a stable order', () => {
    const filter = parseLocalGraphFilter({
      tag: ['zeta', 'alpha'],
      type: 'doc',
      from: '2026-01-01',
      to: '2026-01-31',
      pinned: '1',
    })
    const query = localFilterQueryString(filter)
    expect(query).toBe('tag=alpha&tag=zeta&type=doc&from=2026-01-01&to=2026-01-31&pinned=1')
    const params = Object.fromEntries(new URLSearchParams(query))
    const tags = new URLSearchParams(query).getAll('tag')
    // The query string canonicalises the order, so the round trip returns the same filter sorted.
    expect(parseLocalGraphFilter({ ...params, tag: tags })).toEqual({
      ...filter,
      tags: ['alpha', 'zeta'],
    })
  })

  it('is empty for no filter, and a pinned empty filter says so', () => {
    expect(localFilterQueryString(EMPTY_LOCAL_FILTER)).toBe('')
    expect(localFilterActive(EMPTY_LOCAL_FILTER)).toBe(false)
    expect(localFilterQueryString({ ...EMPTY_LOCAL_FILTER, pinned: true })).toBe('pinned=1')
  })

  it('resets when the note changes unless pinned, and survives the same note', () => {
    const filter = parseLocalGraphFilter({ tag: 'math' })
    expect(localFilterAfterNoteChange(filter, 'a', 'b')).toEqual(EMPTY_LOCAL_FILTER)
    expect(localFilterAfterNoteChange(filter, 'a', 'a')).toEqual(filter)
    expect(localFilterAfterNoteChange({ ...filter, pinned: true }, 'a', 'b')).toEqual({
      ...filter,
      pinned: true,
    })
  })

  it('expresses tags and types as graph filter conditions for preset reuse', () => {
    const filter = parseLocalGraphFilter({ tag: 'math', type: 'doc' })
    expect(localFilterConditions(filter)).toEqual([
      { field: 'tag', operator: 'equals', value: 'math' },
      { field: 'kind', operator: 'equals', value: 'doc' },
    ])
  })
})
