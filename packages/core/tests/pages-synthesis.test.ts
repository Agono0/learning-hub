import { describe, expect, it } from 'vitest'
import {
  SYNTHESIS_DISMISSAL_DAYS,
  SYNTHESIS_ROW_CAP,
  dismissalHolds,
  synthesisPairKey,
  synthesisPairs,
  type LinkGraph,
} from '../src/pages'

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

const labels = new Map([
  ['a', 'left'],
  ['a2', 'left'],
  ['b', 'right'],
  ['b2', 'right'],
  ['s', 'middle'],
])

// a and b are in different clusters and share the neighbour s.
const graph = g([
  ['a', 'a2'],
  ['b', 'b2'],
  ['s', 'a'],
  ['s', 'b'],
])

describe('synthesis pairs (KNW-207)', () => {
  it('suggests a pair from different clusters with the pages they share', () => {
    const { rows, total } = synthesisPairs(graph, labels)
    const pair = rows.find((r) => r.from === 'a' && r.to === 'b')
    expect(pair).toEqual({ from: 'a', to: 'b', shared: ['s'], sharedCount: 1 })
    expect(total).toBeGreaterThanOrEqual(1)
  })

  it('suggests two pages in one cluster when they sit under different top level folders', () => {
    const same = new Map([
      ['a', 'one'],
      ['b', 'one'],
      ['s', 'one'],
    ])
    const domains = new Map([
      ['a', 'folder-left'],
      ['b', 'folder-right'],
    ])
    const { rows } = synthesisPairs(graph, same, { domains })
    expect(rows.some((r) => r.from === 'a' && r.to === 'b')).toBe(true)
  })

  it('never suggests two pages in the same cluster', () => {
    const { rows } = synthesisPairs(graph, labels)
    expect(rows.some((r) => r.from === 'a' && r.to === 'a2')).toBe(false)
  })

  it('never suggests a pair that already links either way', () => {
    const linked = g([
      ['a', 'b'],
      ['s', 'a'],
      ['s', 'b'],
    ])
    const { rows } = synthesisPairs(linked, labels)
    expect(rows.some((r) => r.from === 'a' && r.to === 'b')).toBe(false)
  })

  it('orders by how many neighbours the pair shares', () => {
    const wide = g([
      ['s1', 'a'],
      ['s1', 'b'],
      ['s2', 'a'],
      ['s2', 'b'],
      ['s3', 'c'],
      ['s3', 'd'],
      ['s1', 'c'],
      ['s1', 'd'],
    ])
    const flat = new Map([
      ['a', 'l'],
      ['b', 'r'],
      ['c', 'l'],
      ['d', 'r'],
      ['s1', 'm'],
      ['s2', 'm'],
      ['s3', 'm'],
    ])
    const { rows } = synthesisPairs(wide, flat)
    expect(rows[0]).toEqual({ from: 'a', to: 'b', shared: ['s1', 's2'], sharedCount: 2 })
  })

  it('caps the list at ten rows and reports the true count', () => {
    const ids = Array.from({ length: 8 }, (_, i) => `p${i}`)
    const edges: [string, string][] = []
    const flat = new Map<string, string>()
    for (let i = 0; i < ids.length; i++) {
      edges.push(['hub', ids[i]!])
      flat.set(ids[i]!, i % 2 === 0 ? 'l' : 'r')
    }
    flat.set('hub', 'm')
    const { rows, total } = synthesisPairs(g(edges), flat)
    expect(rows.length).toBe(SYNTHESIS_ROW_CAP)
    expect(total).toBe(16)
  })

  it('keeps a dismissed pair quiet for 90 days and shows it again after', () => {
    const now = 1_800_000_000_000
    const day = 24 * 60 * 60 * 1000
    const dismissed = new Map([[synthesisPairKey('a', 'b'), now - 10 * day]])
    const { rows } = synthesisPairs(graph, labels, { dismissed, now })
    expect(rows.some((r) => r.from === 'a' && r.to === 'b')).toBe(false)
    const later = now + SYNTHESIS_DISMISSAL_DAYS * day
    const after = synthesisPairs(graph, labels, { dismissed, now: later })
    expect(after.rows.some((r) => r.from === 'a' && r.to === 'b')).toBe(true)
  })

  it('keys a pair the same way whichever order it is written in', () => {
    expect(synthesisPairKey('a', 'b')).toBe(synthesisPairKey('b', 'a'))
  })

  it('a dismissal holds until the window passes', () => {
    const day = 24 * 60 * 60 * 1000
    expect(dismissalHolds(0, (SYNTHESIS_DISMISSAL_DAYS - 1) * day)).toBe(true)
    expect(dismissalHolds(0, SYNTHESIS_DISMISSAL_DAYS * day)).toBe(false)
  })
})
