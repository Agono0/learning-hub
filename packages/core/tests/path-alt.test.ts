/**
 * Alternate routes (spec 05.41 KNW-543): up to three further paths that share
 * no middle note with each other, ordered by length then recency, with the
 * reason stated when there is no disjoint route, and the same hop and visited
 * caps as the shortest search.
 */
import { describe, expect, it } from 'vitest'
import { MAX_PATH_STEPS } from '../src/pages/graph-analysis'
import type { LinkGraph } from '../src/pages/link-graph'
import {
  ALT_PATH_MAX_STEPS,
  alternatePaths,
  MAX_ALTERNATES,
  middleOf,
} from '../src/knowledge-graph/path-alt'

/** A graph from edge pairs; node titles are the ids. */
function graph(edges: [string, string][], nodes: string[] = []): LinkGraph {
  const ids = new Set<string>(nodes)
  for (const [a, b] of edges) {
    ids.add(a)
    ids.add(b)
  }
  return {
    nodes: [...ids].map((id) => ({ id, title: id, degree: 0 })),
    edges: edges.map(([from, to]) => ({ from, to, weight: 1 })),
  }
}

describe('alternatePaths', () => {
  it('returns the shortest route first and up to three disjoint alternates', () => {
    // a -> b -> d, a -> c -> d, a -> e -> f -> d, a -> g -> d
    const g = graph([
      ['a', 'b'],
      ['b', 'd'],
      ['a', 'c'],
      ['c', 'd'],
      ['a', 'e'],
      ['e', 'f'],
      ['f', 'd'],
      ['a', 'g'],
      ['g', 'd'],
    ])
    const out = alternatePaths(g, 'a', 'd')
    expect(out.paths[0]?.steps).toBe(2)
    expect(out.paths.length).toBeLessThanOrEqual(MAX_ALTERNATES + 1)
    // No two paths share a middle note.
    const middles = out.paths.map((p) => middleOf(p).join(','))
    expect(new Set(middles).size).toBe(middles.length)
    expect(out.reason).toBe('ok')
  })

  it('offers nothing extra when every other route shares the only middle note', () => {
    // a -> m -> d is the only middle note available.
    const g = graph([
      ['a', 'm'],
      ['m', 'd'],
      ['a', 'x'],
      ['x', 'm'],
      ['m', 'y'],
      ['y', 'd'],
    ])
    const out = alternatePaths(g, 'a', 'd')
    expect(out.paths).toHaveLength(1)
    expect(out.paths[0]?.nodes).toEqual(['a', 'm', 'd'])
    expect(out.reason).toBe('no-disjoint')
  })

  it('says unreachable when there is no route at all', () => {
    const out = alternatePaths(graph([['a', 'b']]), 'a', 'zzz')
    expect(out.paths).toEqual([])
    expect(out.reason).toBe('unreachable')
  })

  it('applies the 8 hop cap and says so', () => {
    const chain: [string, string][] = []
    for (let i = 0; i < 12; i++) chain.push([`n${i}`, `n${i + 1}`])
    const out = alternatePaths(graph(chain), 'n0', 'n12')
    expect(out.paths).toEqual([])
    expect(out.reason).toBe('depth')
    expect(ALT_PATH_MAX_STEPS).toBe(8)
    // One rule at two sites: ALT_PATH_MAX_STEPS in knowledge-graph/path-alt.ts and
    // MAX_PATH_STEPS in pages/graph-analysis.ts. The module imports the constant so a
    // drift between two copies of a hop limit is impossible rather than merely unlikely.
    expect(ALT_PATH_MAX_STEPS).toBe(MAX_PATH_STEPS)
    // One hop under the cap is found.
    const short = alternatePaths(graph(chain), 'n0', 'n8')
    expect(short.paths[0]?.steps).toBe(8)
  })

  it('stops at the visited cap and reports it', () => {
    const edges: [string, string][] = []
    for (let i = 0; i < 40; i++) edges.push(['s', `a${i}`])
    for (let i = 0; i < 40; i++) edges.push([`a${i}`, 't'])
    const out = alternatePaths(graph(edges), 's', 't', { visitedCap: 5 })
    expect(out.reason).toBe('limit')
    expect(out.paths).toEqual([])
  })

  it('orders alternates by length, then by the most recently updated note', () => {
    const g = graph([
      ['a', 'b'],
      ['b', 'z'],
      ['a', 'c'],
      ['c', 'z'],
      ['a', 'd'],
      ['d', 'e'],
      ['e', 'z'],
    ])
    const updatedAt = new Map<string, number>([
      ['b', 1],
      ['c', 9],
    ])
    const out = alternatePaths(g, 'a', 'z', { updatedAt })
    const twoHop = out.paths.filter((p) => p.steps === 2).map((p) => p.nodes[1])
    expect(twoHop).toEqual(['c', 'b'])
    const last = out.paths[out.paths.length - 1]
    expect(last?.steps).toBe(3)
  })

  it('never offers an alternate shorter than the shortest route', () => {
    const g = graph([
      ['a', 'b'],
      ['b', 'z'],
      ['a', 'c'],
      ['c', 'z'],
    ])
    const out = alternatePaths(g, 'a', 'z')
    const floor = out.paths[0]?.steps ?? 0
    for (const path of out.paths) expect(path.steps).toBeGreaterThanOrEqual(floor)
  })

  it('caps the request at three alternates however many are asked for', () => {
    const g = graph([
      ['a', 'b1'],
      ['b1', 'z'],
      ['a', 'b2'],
      ['b2', 'z'],
      ['a', 'b3'],
      ['b3', 'z'],
      ['a', 'b4'],
      ['b4', 'z'],
      ['a', 'b5'],
      ['b5', 'z'],
    ])
    const out = alternatePaths(g, 'a', 'z', { max: 99 })
    expect(out.paths).toHaveLength(MAX_ALTERNATES + 1)
  })

  it('answers the same note as a zero hop path', () => {
    const out = alternatePaths(graph([['a', 'b']]), 'a', 'a')
    expect(out.paths).toEqual([{ nodes: ['a'], steps: 0 }])
  })
})
