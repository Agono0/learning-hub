import { expect, it } from 'vitest'
import { layoutForceGraph } from '../src/pages/graph-layout'

const ids = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}` }))

it('is deterministic and keeps every node inside the unit square', () => {
  const nodes = ids(12)
  const edges = nodes.slice(1).map((n) => ({ from: 'p0', to: n.id }))
  const a = layoutForceGraph(nodes, edges)
  const b = layoutForceGraph(nodes, edges)
  expect([...a]).toEqual([...b])
  for (const { x, y } of a.values()) {
    expect(x).toBeGreaterThanOrEqual(-0.0001)
    expect(x).toBeLessThanOrEqual(1.0001)
    expect(y).toBeGreaterThanOrEqual(-0.0001)
    expect(y).toBeLessThanOrEqual(1.0001)
  }
})

it('pulls linked pages closer than unlinked ones and never stacks two nodes', () => {
  const nodes = ids(6)
  const pos = layoutForceGraph(nodes, [
    { from: 'p0', to: 'p1' },
    { from: 'p1', to: 'p2' },
  ])
  const d = (a: string, b: string) =>
    Math.hypot(pos.get(a)!.x - pos.get(b)!.x, pos.get(a)!.y - pos.get(b)!.y)
  expect(d('p0', 'p1')).toBeLessThan(d('p0', 'p5'))
  for (const a of nodes)
    for (const b of nodes) if (a.id < b.id) expect(d(a.id, b.id)).toBeGreaterThan(0.01)
})

it('handles the empty graph, one node and edges to unknown ids', () => {
  expect(layoutForceGraph([], []).size).toBe(0)
  expect(layoutForceGraph(ids(1), []).get('p0')).toEqual({ x: 0.5, y: 0.5 })
  expect(layoutForceGraph(ids(2), [{ from: 'p0', to: 'zz' }]).size).toBe(2)
})
