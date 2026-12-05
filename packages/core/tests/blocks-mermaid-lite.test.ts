/**
 * Dependency-free mermaid subset: flowchart and sequence parsing and layout (PR-A, lane IDE).
 */
import { describe, expect, it } from 'vitest'
import { renderMermaidLite, type MermaidFlowchart } from '../src/blocks/mermaid-lite'

function flow(src: string): MermaidFlowchart {
  const m = renderMermaidLite(src)
  if (m.kind !== 'flowchart') throw new Error(`expected flowchart, got ${m.kind}`)
  return m
}

describe('flowchart parsing', () => {
  it('parses nodes, shapes and a simple edge', () => {
    const m = flow('flowchart TD\n  A[Start] --> B(Decide) --> C{Sure?}')
    expect(m.direction).toBe('TB')
    expect(m.nodes.map((n) => [n.id, n.label, n.shape])).toEqual([
      ['A', 'Start', 'rect'],
      ['B', 'Decide', 'rounded'],
      ['C', 'Sure?', 'diamond'],
    ])
    expect(m.edges).toHaveLength(2)
    expect(m.edges[0]).toMatchObject({ from: 'A', to: 'B', style: 'solid', label: null })
  })

  it('reads edge labels in both positions and the dotted and thick styles', () => {
    const m = flow('graph LR\n  A -- yes --> B\n  B -.->|maybe| C\n  C ==> D')
    expect(m.direction).toBe('LR')
    expect(m.edges[0]).toMatchObject({ from: 'A', to: 'B', label: 'yes', style: 'solid' })
    expect(m.edges[1]).toMatchObject({ from: 'B', to: 'C', label: 'maybe', style: 'dotted' })
    expect(m.edges[2]).toMatchObject({ from: 'C', to: 'D', style: 'thick' })
  })

  it('handles semicolons, comments, quoted labels and bare ids', () => {
    const m = flow('flowchart TB\n  %% a comment\n  A["a; b"] --> B; B --> C')
    expect(m.nodes.map((n) => n.id)).toEqual(['A', 'B', 'C'])
    expect(m.nodes[0].label).toBe('a; b')
    expect(m.edges).toHaveLength(2)
  })

  it('keeps Arabic labels', () => {
    const m = flow('flowchart TB\n  ب[البداية] --> ت[النهاية]')
    expect(m.nodes.map((n) => n.label)).toEqual(['البداية', 'النهاية'])
    expect(m.edges[0]).toMatchObject({ from: 'ب', to: 'ت' })
  })
})

describe('flowchart layout', () => {
  it('layers sources above sinks for TB and below for BT', () => {
    const tb = flow('flowchart TB\n  A --> B --> C')
    const byId = (m: MermaidFlowchart, id: string) => m.nodes.find((n) => n.id === id)!
    expect(byId(tb, 'A').y).toBeLessThan(byId(tb, 'B').y)
    expect(byId(tb, 'B').y).toBeLessThan(byId(tb, 'C').y)
    const bt = flow('flowchart BT\n  A --> B --> C')
    expect(byId(bt, 'A').y).toBeGreaterThan(byId(bt, 'B').y)
  })

  it('keeps every node inside the reported bounds with no same-layer overlap', () => {
    const m = flow('flowchart LR\n  A --> B\n  A --> C\n  B --> D\n  C --> D')
    for (const n of m.nodes) {
      expect(n.x).toBeGreaterThanOrEqual(0)
      expect(n.y).toBeGreaterThanOrEqual(0)
      expect(n.x + n.w).toBeLessThanOrEqual(m.width)
      expect(n.y + n.h).toBeLessThanOrEqual(m.height)
    }
    // B and C share a layer in LR, so their y ranges must not overlap.
    const b = m.nodes.find((n) => n.id === 'B')!
    const c = m.nodes.find((n) => n.id === 'C')!
    expect(Math.max(b.y, c.y)).toBeGreaterThanOrEqual(Math.min(b.y + b.h, c.y + c.h))
  })

  it('survives a cycle without hanging', () => {
    const m = flow('flowchart TD\n  A --> B\n  B --> A')
    expect(m.nodes).toHaveLength(2)
  })
})

describe('sequence diagrams', () => {
  it('parses participants, aliases and message styles in order', () => {
    const m = renderMermaidLite(
      'sequenceDiagram\n  participant A as Alice\n  participant B\n  A->>B: hi\n  B-->>A: ack\n  A->>A: think',
    )
    if (m.kind !== 'sequence') throw new Error('expected sequence')
    expect(m.actors.map((a) => [a.id, a.label])).toEqual([
      ['A', 'Alice'],
      ['B', 'B'],
    ])
    expect(m.messages.map((x) => x.style)).toEqual(['solid-arrow', 'dotted-arrow', 'solid-arrow'])
    expect(m.messages[0].text).toBe('hi')
    expect(m.messages[1].y).toBeGreaterThan(m.messages[0].y)
  })

  it('registers actors from first message mention', () => {
    const m = renderMermaidLite('sequenceDiagram\n  X->>Y: only line')
    if (m.kind !== 'sequence') throw new Error('expected sequence')
    expect(m.actors.map((a) => a.id)).toEqual(['X', 'Y'])
  })
})

describe('unsupported input', () => {
  it('reports other diagram types without throwing', () => {
    for (const src of ['classDiagram\n  A <|-- B', 'pie\n  "a": 1', 'gantt\n  title t']) {
      const m = renderMermaidLite(src)
      expect(m.kind).toBe('unsupported')
    }
  })

  it('reports out-of-subset statements instead of failing', () => {
    const m = renderMermaidLite('flowchart TD\n  subgraph x\n  A --> B\n  end')
    expect(m.kind).toBe('unsupported')
    if (m.kind === 'unsupported') expect(m.reason).toContain('subgraph')
  })

  it('reports an empty source and sequence extras', () => {
    expect(renderMermaidLite('').kind).toBe('unsupported')
    expect(renderMermaidLite('sequenceDiagram\n  loop x\n  end').kind).toBe('unsupported')
  })
})
