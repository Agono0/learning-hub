/**
 * Neighborhood engine + local graph view tests (spec 05.22 KNW-362, 05.47 KNW-600).
 * Fixtures are small named graphs; the order the spec pins is asserted exactly.
 */
import { describe, expect, it } from 'vitest'
import type { LinkGraph } from '../src/pages/link-graph'
import {
  buildNeighborhood,
  NEIGHBORHOOD_NODE_CAP,
  NeighborhoodError,
} from '../src/knowledge-graph/neighborhood'
import {
  buildLocalGraphView,
  LOCAL_GRAPH_NODE_CAP,
  localGraphCacheFresh,
  localGraphCacheKey,
  parseLocalGraphQuery,
} from '../src/knowledge-graph/local'

function graph(nodes: [string, string][], edges: [string, string][]): LinkGraph {
  const degree = new Map<string, number>()
  for (const [a, b] of edges) {
    degree.set(a, (degree.get(a) ?? 0) + 1)
    degree.set(b, (degree.get(b) ?? 0) + 1)
  }
  return {
    nodes: nodes.map(([id, title]) => ({ id, title, degree: degree.get(id) ?? 0 })),
    edges: edges.map(([from, to]) => ({ from, to, weight: 1 })),
  }
}

// A - B - C - D chain, plus A - E.
const CHAIN = graph(
  [
    ['a', 'Alpha'],
    ['b', 'Beta'],
    ['c', 'Gamma'],
    ['d', 'Delta'],
    ['e', 'Epsilon'],
  ],
  [
    ['a', 'b'],
    ['b', 'c'],
    ['c', 'd'],
    ['a', 'e'],
  ],
)

describe('buildNeighborhood (KNW-362)', () => {
  it('expands breadth first to the chosen depth', () => {
    const n = buildNeighborhood(CHAIN, 'a', { depth: 2 })
    const depthOf = new Map(n.nodes.map((x) => [x.id, x.depth]))
    expect(depthOf.get('a')).toBe(0)
    expect(depthOf.get('b')).toBe(1)
    expect(depthOf.get('e')).toBe(1)
    expect(depthOf.get('c')).toBe(2)
    expect(depthOf.has('d')).toBe(false)
  })

  it('defaults to depth 2 and direction both', () => {
    const n = buildNeighborhood(CHAIN, 'a')
    expect(n.depth).toBe(2)
    expect(n.direction).toBe('both')
  })

  it('rejects depth outside 1..5', () => {
    expect(() => buildNeighborhood(CHAIN, 'a', { depth: 0 })).toThrow(NeighborhoodError)
    expect(() => buildNeighborhood(CHAIN, 'a', { depth: 6 })).toThrowError(/between 1 and 5/)
    expect(() => buildNeighborhood(CHAIN, 'a', { depth: 2.5 })).toThrow(NeighborhoodError)
  })

  it('rejects an unknown direction and an unknown focus', () => {
    expect(() => buildNeighborhood(CHAIN, 'a', { direction: 'sideways' as never })).toThrow(
      NeighborhoodError,
    )
    expect(() => buildNeighborhood(CHAIN, 'missing')).toThrowError(/not in the graph/)
  })

  it('respects direction: out follows links, in follows backlinks', () => {
    const n = buildNeighborhood(CHAIN, 'b', { depth: 1, direction: 'out' })
    expect(n.nodes.map((x) => x.id).sort()).toEqual(['b', 'c'])
    const back = buildNeighborhood(CHAIN, 'b', { depth: 1, direction: 'in' })
    expect(back.nodes.map((x) => x.id).sort()).toEqual(['a', 'b'])
  })

  it('breaks expansion ties by link count, then title', () => {
    // Focus f links to x (degree 1) and y (degree 2): y expands first.
    const g = graph(
      [
        ['f', 'Focus'],
        ['x', 'Xray'],
        ['y', 'Yankee'],
        ['z', 'Zulu'],
      ],
      [
        ['f', 'x'],
        ['f', 'y'],
        ['y', 'z'],
      ],
    )
    const n = buildNeighborhood(g, 'f', { depth: 1 })
    const ids = n.nodes.filter((x) => x.depth === 1).map((x) => x.id)
    expect(ids[0]).toBe('y')
  })

  it('counts hidden neighbours on depth-limited nodes (rule 7)', () => {
    const n = buildNeighborhood(CHAIN, 'b', { depth: 1 })
    const b = n.nodes.find((x) => x.id === 'b')!
    // b's neighbours a and c are included, so nothing hidden on b; c is not
    // in the view, but c's neighbour d is hidden from c's perspective only
    // when c is present. With depth 1 c is excluded; a's hidden count is 1 (e).
    const a = n.nodes.find((x) => x.id === 'a')!
    expect(a.hiddenNeighbors).toBe(1) // e is hidden
    expect(b.hiddenNeighbors).toBe(0)
  })

  it('stops at the node cap and reports the drop count (rule 4)', () => {
    const nodes: [string, string][] = [['f', 'Focus']]
    const edges: [string, string][] = []
    for (let i = 0; i < 12; i++) {
      nodes.push([`n${i}`, `Node ${i}`])
      edges.push(['f', `n${i}`])
    }
    const g = graph(nodes, edges)
    const n = buildNeighborhood(g, 'f', { depth: 1, cap: 5 })
    expect(n.capped).toBe(true)
    expect(n.nodes).toHaveLength(5)
    expect(n.dropped).toBe(8) // 12 candidates, 4 admitted
  })

  it('has a 500 node default cap constant', () => {
    expect(NEIGHBORHOOD_NODE_CAP).toBe(500)
  })
})

describe('parseLocalGraphQuery (KNW-600)', () => {
  it('defaults to depth 1 and direction all', () => {
    expect(parseLocalGraphQuery({})).toEqual({ depth: 1, direction: 'all' })
  })

  it('accepts depth 1 to 3', () => {
    expect(parseLocalGraphQuery({ depth: '3' }).depth).toBe(3)
  })

  it('rejects depth 4 (acceptance: depth 4 is rejected)', () => {
    expect(() => parseLocalGraphQuery({ depth: '4' })).toThrow(NeighborhoodError)
    expect(() => parseLocalGraphQuery({ depth: 0 })).toThrow(NeighborhoodError)
    expect(() => parseLocalGraphQuery({ depth: 'two' })).toThrow(NeighborhoodError)
  })

  it('maps direction names and rejects unknown ones', () => {
    expect(parseLocalGraphQuery({ direction: 'outgoing' }).direction).toBe('outgoing')
    expect(() => parseLocalGraphQuery({ direction: 'up' })).toThrow(NeighborhoodError)
  })
})

describe('buildLocalGraphView (KNW-600)', () => {
  it('marks the open note as the focus', () => {
    const v = buildLocalGraphView(CHAIN, 'b', { depth: 2 })
    expect(v.nodes.find((n) => n.isFocus)?.id).toBe('b')
    expect(v.notice).toBeNull()
  })

  it('drops the 301st node with a notice (acceptance)', () => {
    const nodes: [string, string][] = [['f', 'Focus']]
    const edges: [string, string][] = []
    for (let i = 0; i < LOCAL_GRAPH_NODE_CAP + 5; i++) {
      nodes.push([`n${i}`, `Node ${i}`])
      edges.push(['f', `n${i}`])
    }
    const v = buildLocalGraphView(graph(nodes, edges), 'f', { depth: 1 })
    expect(v.nodes).toHaveLength(LOCAL_GRAPH_NODE_CAP)
    expect(v.notice).toEqual({ capped: true, dropped: 6 }) // 305 candidates, 299 admitted beside the focus
  })

  it('limits depth to 3 even when asked for more', () => {
    expect(() => buildLocalGraphView(CHAIN, 'a', { depth: 4 })).toThrow(NeighborhoodError)
  })

  it('builds a stable cache key and a 60 second freshness window (KNW-604)', () => {
    const k1 = localGraphCacheKey('w', 'a', 1, 'all')
    expect(k1).toBe(localGraphCacheKey('w', 'a', 1, 'all'))
    expect(k1).not.toBe(localGraphCacheKey('w', 'a', 2, 'all'))
    expect(localGraphCacheFresh(1000, 1000 + 59_999)).toBe(true)
    expect(localGraphCacheFresh(1000, 1000 + 60_000)).toBe(false)
  })
})
