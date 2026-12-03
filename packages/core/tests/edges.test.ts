import { describe, expect, it } from 'vitest'
import {
  EDGE_FILTER_ALL_KEY,
  EDGE_KINDS,
  countByKind,
  dedupeEdges,
  edgeId,
  edgeLabelKey,
  edgeLabelKeys,
  filterByKind,
  isEdgeKind,
  makeEdge,
  withoutSource,
} from '../src/knowledge-graph/edges'

describe('edge kinds', () => {
  it('keeps the list closed and known', () => {
    expect([...EDGE_KINDS]).toEqual(['link', 'relation', 'embed'])
    expect(isEdgeKind('relation')).toBe(true)
    expect(isEdgeKind('tag')).toBe(false)
  })

  it('gives every kind a label key and the filter an all entry', () => {
    expect(edgeLabelKeys()).toEqual([
      'edge.kind.link',
      'edge.kind.relation',
      'edge.kind.embed',
      EDGE_FILTER_ALL_KEY,
    ])
    expect(edgeLabelKey('relation')).toBe('edge.kind.relation')
  })

  it('keeps two kinds between the same pair as two edges', () => {
    const link = makeEdge({ sourceId: 'a', targetId: 'b', kind: 'link' })
    const relation = makeEdge({
      sourceId: 'a',
      targetId: 'b',
      kind: 'relation',
      propertyName: 'depends on',
    })
    expect(link.id).not.toBe(relation.id)
    expect(dedupeEdges([link, relation])).toHaveLength(2)
  })

  it('collapses a second copy of the same kind', () => {
    const one = makeEdge({ sourceId: 'a', targetId: 'b', kind: 'link' })
    const two = makeEdge({ sourceId: 'a', targetId: 'b', kind: 'link' })
    expect(dedupeEdges([one, two])).toHaveLength(1)
  })

  it('separates two relations on the same pair by property name', () => {
    const a = makeEdge({ sourceId: 'a', targetId: 'b', kind: 'relation', propertyName: 'author' })
    const b = makeEdge({ sourceId: 'a', targetId: 'b', kind: 'relation', propertyName: 'editor' })
    expect(a.id).not.toBe(b.id)
    expect(dedupeEdges([a, b])).toHaveLength(2)
  })

  it('carries the property name on a relation and none on a link or embed', () => {
    expect(
      makeEdge({ sourceId: 'a', targetId: 'b', kind: 'relation', propertyName: 'depends on' })
        .propertyName,
    ).toBe('depends on')
    expect(
      makeEdge({ sourceId: 'a', targetId: 'b', kind: 'link', propertyName: 'ignored' })
        .propertyName,
    ).toBe('')
  })

  it('prefers a stored edge over a virtual one with the same identity', () => {
    const virtual = makeEdge({ sourceId: 'a', targetId: 'b', kind: 'relation', virtual: true })
    const stored = makeEdge({ sourceId: 'a', targetId: 'b', kind: 'relation' })
    expect(dedupeEdges([virtual, stored])[0]!.virtual).toBe(false)
    expect(dedupeEdges([stored, virtual])[0]!.virtual).toBe(false)
  })

  it('filters by kind and treats null as every kind', () => {
    const edges = [
      makeEdge({ sourceId: 'a', targetId: 'b', kind: 'link' }),
      makeEdge({ sourceId: 'a', targetId: 'c', kind: 'relation', propertyName: 'relates to' }),
      makeEdge({ sourceId: 'a', targetId: 'd', kind: 'embed' }),
    ]
    expect(filterByKind(edges, null)).toHaveLength(3)
    expect(filterByKind(edges, 'relation')).toHaveLength(1)
    expect(filterByKind(edges, 'embed')[0]!.targetId).toBe('d')
  })

  it('counts every kind, zero included', () => {
    const edges = [
      makeEdge({ sourceId: 'a', targetId: 'b', kind: 'link' }),
      makeEdge({ sourceId: 'a', targetId: 'c', kind: 'link' }),
      makeEdge({ sourceId: 'a', targetId: 'd', kind: 'embed' }),
    ]
    expect(countByKind(edges)).toEqual({ link: 2, relation: 0, embed: 1 })
  })

  it('removes every edge the source wrote and keeps the rest', () => {
    const edges = [
      makeEdge({ sourceId: 'a', targetId: 'b', kind: 'link' }),
      makeEdge({ sourceId: 'a', targetId: 'b', kind: 'relation', propertyName: 'relates to' }),
      makeEdge({ sourceId: 'b', targetId: 'a', kind: 'link' }),
    ]
    expect(withoutSource(edges, 'a').map((e) => e.sourceId)).toEqual(['b'])
  })

  it('builds the same id from the same parts', () => {
    expect(edgeId('a', 'b', 'relation', 'x')).toBe(edgeId('a', 'b', 'relation', 'x'))
    expect(edgeId('a', 'b', 'relation', 'x')).not.toBe(edgeId('a', 'b', 'relation', 'y'))
    expect(edgeId('a', 'b', 'link', 'x')).toBe(edgeId('a', 'b', 'link', 'y'))
  })
})
