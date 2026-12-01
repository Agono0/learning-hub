import { describe, expect, it } from 'vitest'
import { sharedTags, suggestBridges, type LinkGraph } from '../src/pages'

function g(edges: [string, string][], extra: string[] = []): LinkGraph {
  const ids = new Set<string>(extra)
  for (const [a, b] of edges) {
    ids.add(a)
    ids.add(b)
  }
  return {
    nodes: [...ids].sort().map((id) => ({ id, title: id.toUpperCase(), degree: 0 })),
    edges: edges.map(([from, to]) => ({ from, to, weight: 1 })),
  }
}

describe('shared tags (KNW-203 rule 2)', () => {
  it('matches a tag written with Arabic diacritics against the same tag without them', () => {
    const { rows, total } = sharedTags(['مُذاكرة', 'garden'], ['مذاكرة'])
    expect(total).toBe(1)
    expect(rows).toEqual([{ key: 'مذاكرة', label: 'مُذاكرة' }])
  })

  it('ignores case and repeats and sorts by key', () => {
    const { rows, total } = sharedTags(['Garden', 'garden', 'Soil'], ['SOIL', 'garden', 'garden'])
    expect(total).toBe(2)
    expect(rows.map((r) => r.key)).toEqual(['garden', 'soil'])
  })

  it('keeps the first spelling of the first page as the label', () => {
    expect(sharedTags(['Garden'], ['garden']).rows[0]).toEqual({ key: 'garden', label: 'Garden' })
  })

  it('caps the list and still reports the true count', () => {
    const many = Array.from({ length: 25 }, (_, i) => `tag-${String(i).padStart(2, '0')}`)
    const { rows, total } = sharedTags(many, many)
    expect(rows.length).toBe(20)
    expect(total).toBe(25)
  })

  it('answers an empty list when nothing is shared', () => {
    expect(sharedTags(['a'], ['b'])).toEqual({ rows: [], total: 0 })
  })
})

describe('bridge suggestions (KNW-203 rule 3)', () => {
  // a and b are in separate clusters; m links to a and sits in b's cluster.
  const graph = g([
    ['a', 'a2'],
    ['b', 'b2'],
    ['b2', 'b3'],
    ['m', 'a'],
    ['m', 'b2'],
  ])
  const labels = new Map([
    ['a', 'a'],
    ['a2', 'a'],
    ['b', 'b'],
    ['b2', 'b'],
    ['b3', 'b'],
    ['m', 'b'],
  ])

  it('suggests the page that links to one side and sits in the other cluster', () => {
    const rows = suggestBridges(graph, 'a', 'b', labels)
    expect(rows[0]).toEqual({
      id: 'm',
      linksTo: 'from',
      sharedNeighbours: 1,
      clusterSize: 4,
    })
  })

  it('never suggests a page that already links to both sides', () => {
    const both = g([
      ['a', 'm'],
      ['b', 'm'],
    ])
    const flat = new Map([
      ['a', 'x'],
      ['b', 'x'],
      ['m', 'x'],
    ])
    expect(suggestBridges(both, 'a', 'b', flat)).toEqual([])
  })

  it('never suggests the pair itself and answers nothing for one page', () => {
    expect(suggestBridges(graph, 'a', 'a', labels)).toEqual([])
    expect(suggestBridges(graph, 'a', 'b', new Map())).toEqual([])
  })

  it('ranks by how much of the other cluster the candidate reaches', () => {
    const wide = g([
      ['a', 'm1'],
      ['a', 'm2'],
      ['b', 'b2'],
      ['b2', 'b3'],
      ['m1', 'b2'],
      ['m2', 'b2'],
      ['m2', 'b3'],
    ])
    const flat = new Map([
      ['a', 'a'],
      ['b', 'b'],
      ['b2', 'b'],
      ['b3', 'b'],
      ['m1', 'b'],
      ['m2', 'b'],
    ])
    expect(suggestBridges(wide, 'a', 'b', flat).map((r) => r.id)).toEqual(['m2', 'm1'])
  })
})
