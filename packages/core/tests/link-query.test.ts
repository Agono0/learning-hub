import { describe, expect, it } from 'vitest'
import {
  commonNeighbours,
  LinkQueryError,
  runLinkQuery,
  type QueryEdge,
} from '../src/knowledge-graph/link-query'

const ids = ['a', 'b', 'c', 'd', 'e', 'x']
const edges: QueryEdge[] = [
  { from: 'a', to: 'b' },
  { from: 'a', to: 'c' },
  { from: 'b', to: 'd' },
  { from: 'c', to: 'd' },
  { from: 'd', to: 'e', type: 'embed' },
]

describe('link graph query', () => {
  it('walks out links by depth and counts shortest paths', () => {
    const r = runLinkQuery(ids, edges, { from: 'a', direction: 'out', depth: 2 })
    expect(r.nodes).toEqual([
      { pageId: 'b', distance: 1, paths: 1 },
      { pageId: 'c', distance: 1, paths: 1 },
      { pageId: 'd', distance: 2, paths: 2 },
    ])
  })

  it('walks in links and both directions', () => {
    expect(
      runLinkQuery(ids, edges, { from: 'd', direction: 'in', depth: 1 }).nodes.map((n) => n.pageId),
    ).toEqual(['b', 'c'])
    expect(
      runLinkQuery(ids, edges, { from: 'd', direction: 'both', depth: 1 }).nodes.map(
        (n) => n.pageId,
      ),
    ).toEqual(['b', 'c', 'e'])
  })

  it('filters by link type', () => {
    const r = runLinkQuery(ids, edges, { from: 'd', direction: 'out', depth: 3, types: ['embed'] })
    expect(r.nodes.map((n) => n.pageId)).toEqual(['e'])
  })

  it('cuts at the limit and keeps the real total', () => {
    const r = runLinkQuery(ids, edges, { from: 'a', direction: 'out', depth: 3, limit: 2 })
    expect(r.nodes).toHaveLength(2)
    expect(r.truncated).toBe(true)
    expect(r.total).toBe(4)
  })

  it('rejects a bad depth, a bad direction and an unknown page', () => {
    const run = (q: Partial<Parameters<typeof runLinkQuery>[2]>) =>
      runLinkQuery(ids, edges, { from: 'a', direction: 'out', depth: 1, ...q })
    expect(() => run({ depth: 0 })).toThrow(LinkQueryError)
    expect(() => run({ depth: 6 })).toThrow(/1 to 5/)
    expect(() => run({ direction: 'sideways' as 'in' })).toThrow(/direction/)
    expect(() => run({ from: 'nope' })).toThrow(/not in the graph/)
  })

  it('finds common neighbours', () => {
    expect(commonNeighbours(edges, 'b', 'c')).toEqual(['a', 'd'])
    expect(commonNeighbours(edges, 'a', 'x')).toEqual([])
  })
})
