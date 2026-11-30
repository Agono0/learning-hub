import { describe, expect, it } from 'vitest'
import {
  bottleneckShares,
  bridgePages,
  buildClusters,
  clusterChange,
  clusteringCoefficient,
  commonNeighbours,
  connectedComponents,
  crossClusterPairs,
  degreeOf,
  detectClusters,
  graphMetrics,
  shortestPath,
  toTwoDecimals,
  undirectedAdjacency,
  type LinkGraph,
} from '../src/pages'

function g(edges: [string, string, number?][], extra: string[] = []): LinkGraph {
  const ids = new Set<string>(extra)
  for (const [a, b] of edges) {
    ids.add(a)
    ids.add(b)
  }
  return {
    nodes: [...ids].sort().map((id) => ({ id, title: id.toUpperCase(), degree: 0 })),
    edges: edges.map(([from, to, weight]) => ({ from, to, weight: weight ?? 1 })),
  }
}

describe('metrics (KNW-200)', () => {
  it('counts distinct neighbours and shows the link count apart', () => {
    const graph = g([
      ['a', 'b', 2],
      ['b', 'a', 1],
      ['a', 'c'],
    ])
    expect(degreeOf(graph, 'a')).toEqual({ neighbours: 2, links: 4 })
  })
  it('clustering is not defined under two neighbours', () => {
    const adj = undirectedAdjacency(g([['a', 'b']]))
    expect(clusteringCoefficient(adj, 'a')).toBeNull()
    const tri = undirectedAdjacency(
      g([
        ['a', 'b'],
        ['b', 'c'],
        ['a', 'c'],
        ['a', 'd'],
      ]),
    )
    expect(clusteringCoefficient(tri, 'b')).toBe(1)
    expect(toTwoDecimals(clusteringCoefficient(tri, 'a')!)).toBe('0.33')
  })
  it('density is among linked pages and null under two', () => {
    expect(graphMetrics(g([], ['x'])).density).toBeNull()
    const m = graphMetrics(
      g(
        [
          ['a', 'b'],
          ['b', 'c'],
          ['a', 'c'],
        ],
        ['lonely'],
      ),
    )
    expect(m.linkedNodes).toBe(3)
    expect(m.density).toBe(1)
    expect(m.components).toBe(2)
    expect(m.nodes).toBe(4)
  })
})

describe('shortest path (KNW-202)', () => {
  const graph = g(
    [
      ['a', 'b'],
      ['b', 'c'],
      ['a', 'd'],
      ['d', 'c'],
      ['c', 'e'],
    ],
    ['z'],
  )
  it('finds the shortest path with two stable alternatives', () => {
    const r = shortestPath(graph, 'a', 'c')
    expect(r.kind).toBe('path')
    if (r.kind !== 'path') return
    expect(r.length).toBe(2)
    expect(r.steps.map((s) => s.to)).toEqual(['b', 'c'])
    expect(r.alternatives).toHaveLength(1)
    expect(r.alternatives[0]!.map((s) => s.to)).toEqual(['d', 'c'])
  })
  it('marks steps taken against the link direction', () => {
    const r = shortestPath(g([['b', 'a']]), 'a', 'b')
    expect(r.kind === 'path' && r.steps[0]!.reversed).toBe(true)
  })
  it('honours the directed switch', () => {
    expect(shortestPath(g([['b', 'a']]), 'a', 'b', { directed: true }).kind).toBe('not-connected')
  })
  it('reports same page, not connected and too far', () => {
    expect(shortestPath(graph, 'a', 'a').kind).toBe('same-page')
    expect(shortestPath(graph, 'a', 'z').kind).toBe('not-connected')
    const chain = g(
      Array.from({ length: 10 }, (_, i) => [`n${i}`, `n${i + 1}`] as [string, string]),
    )
    expect(shortestPath(chain, 'n0', 'n10').kind).toBe('too-far')
    expect(shortestPath(chain, 'n0', 'n8').kind).toBe('path')
  })
})

describe('common neighbours (KNW-203)', () => {
  it('lists shared neighbours and marks same type bridges', () => {
    const graph = g([
      ['a', 'x'],
      ['b', 'x'],
      ['a', 'y'],
      ['b', 'y'],
      ['a', 'q'],
    ])
    const type = (p: string, n: string) => (n === 'x' ? 'prereq' : p === 'a' ? 'related' : 'cites')
    const r = commonNeighbours(graph, 'a', 'b', type)
    expect(r.total).toBe(2)
    expect(r.rows).toEqual([
      { id: 'x', strongBridge: true },
      { id: 'y', strongBridge: false },
    ])
    expect(commonNeighbours(graph, 'a', 'q').total).toBe(0)
  })
})

describe('bridges and bottlenecks (KNW-204)', () => {
  // Two triangles joined through hub h, ten pages so the report is allowed.
  const edges: [string, string][] = [
    ['a1', 'a2'],
    ['a2', 'a3'],
    ['a1', 'a3'],
    ['a1', 'h'],
    ['b1', 'b2'],
    ['b2', 'b3'],
    ['b1', 'b3'],
    ['b1', 'h'],
  ]
  const graph = g(edges, ['solo1', 'solo2', 'solo3'])
  it('lists articulation pages and needs a larger graph', () => {
    const r = bridgePages(graph)
    expect(Array.isArray(r)).toBe(true)
    if (!Array.isArray(r)) return
    expect(r.map((x) => x.id)).toEqual(['a1', 'b1', 'h'])
    expect(r.every((x) => x.componentsAdded === 1)).toBe(true)
    expect(
      bridgePages(
        g([
          ['a', 'b'],
          ['b', 'c'],
        ]),
      ),
    ).toEqual({ tooSmall: true })
  })
  it('ranks bottleneck pages by share', () => {
    const rows = bottleneckShares(graph)
    expect(rows[0]!.rank).toBe(1)
    expect(['h', 'a1', 'b1']).toContain(rows[0]!.id)
    expect(rows.find((r) => r.id === 'solo1')!.share).toBe(0)
    expect(rows.find((r) => r.id === 'a2')!.share).toBe(0)
    const h = rows.find((r) => r.id === 'h')!
    expect(h.share).toBeGreaterThan(0)
    expect(h.share).toBeLessThanOrEqual(1)
  })
  it('components are sorted largest first', () => {
    const comps = connectedComponents(undirectedAdjacency(graph))
    expect(comps[0]).toHaveLength(7)
    expect(comps).toHaveLength(4)
  })
})

describe('clusters (KNW-201)', () => {
  const edges: [string, string][] = [
    ['a1', 'a2'],
    ['a2', 'a3'],
    ['a1', 'a3'],
    ['b1', 'b2'],
    ['b2', 'b3'],
    ['b1', 'b3'],
    ['p', 'q'],
  ]
  const graph = g(edges, ['loner'])
  it('is deterministic for the same graph and seed', () => {
    const one = [...detectClusters(graph, 0)]
    const two = [...detectClusters(graph, 0)]
    expect(one).toEqual(two)
  })
  it('finds triangles, names topics by central page and leaves small groups unnamed', () => {
    const clusters = buildClusters(graph, detectClusters(graph))
    const topics = clusters.filter((c) => c.kind === 'topic')
    expect(topics).toHaveLength(2)
    expect(topics.every((c) => c.name !== null)).toBe(true)
    expect(clusters.find((c) => c.kind === 'pair')!.name).toBeNull()
    expect(clusters.find((c) => c.kind === 'singleton')!.pages).toEqual(['loner'])
  })
  it('lets a manual assignment win', () => {
    const labels = detectClusters(graph)
    const clusters = buildClusters(graph, labels, new Map([['a3', labels.get('b1')!]]))
    const b = clusters.find((c) => c.id === labels.get('b1'))!
    expect(b.pages).toContain('a3')
  })
  it('does not call a pure relabel a change and flags big moves', () => {
    const before = new Map([
      ['a', '1'],
      ['b', '1'],
      ['c', '2'],
      ['d', '2'],
    ])
    const relabel = new Map([
      ['a', 'x'],
      ['b', 'x'],
      ['c', 'y'],
      ['d', 'y'],
    ])
    expect(clusterChange(before, relabel)).toMatchObject({ moved: 0, notice: false })
    const moved = new Map([
      ['a', 'x'],
      ['b', 'y'],
      ['c', 'y'],
      ['d', 'y'],
    ])
    expect(clusterChange(before, moved).notice).toBe(true)
  })
  it('suggests cross cluster pairs through shared neighbours only', () => {
    const graph2 = g([
      ['a', 'x'],
      ['b', 'x'],
      ['a', 'c'],
    ])
    const labels = new Map([
      ['a', '1'],
      ['c', '1'],
      ['b', '2'],
      ['x', '2'],
    ])
    expect(crossClusterPairs(graph2, labels)).toEqual([
      { a: 'a', b: 'b', shared: 1 },
      { a: 'c', b: 'x', shared: 1 },
    ])
  })
})
