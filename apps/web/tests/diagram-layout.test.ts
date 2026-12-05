import { describe, expect, it } from 'vitest'
import { hasOverlap, layoutNodes } from '../src/lib/diagram-layout'

describe('layoutNodes', () => {
  const crowded = [
    { id: 'a', x: 50, y: 50, width: 22 },
    { id: 'b', x: 52, y: 54, width: 22 },
    { id: 'c', x: 48, y: 52, width: 22 },
  ]
  it('separates overlapping nodes at desktop size', () => {
    const out = layoutNodes(crowded, 900, 506, 64)
    expect(hasOverlap(out, 900, 506, 64)).toBe(false)
  })
  it('keeps nodes inside the container', () => {
    const out = layoutNodes([{ id: 'a', x: 99, y: 99, width: 20 }], 900, 506, 64)
    expect(out[0]!.x).toBeLessThanOrEqual(90)
    expect(out[0]!.y).toBeLessThan(100)
  })
  it('leaves already separated nodes alone', () => {
    const apart = [
      { id: 'a', x: 20, y: 20, width: 20 },
      { id: 'b', x: 80, y: 80, width: 20 },
    ]
    expect(layoutNodes(apart, 900, 506, 64)).toEqual(apart)
  })
})

describe('layoutNodes measured heights and min width', () => {
  it('uses measured heights and a minimum width so tall narrow nodes do not overlap', () => {
    const nodes = [
      { id: 'a', x: 50, y: 40, width: 10 },
      { id: 'b', x: 52, y: 50, width: 10 },
    ]
    const out = layoutNodes(nodes, 600, 300, 64, 12, {
      heights: { a: 110, b: 110 },
      minWidthPx: 132,
    })
    expect(out.every((n) => (n.width / 100) * 600 >= 131)).toBe(true)
    const [a, b] = out
    const sepY = Math.abs(((a!.y - b!.y) / 100) * 300)
    const sepX = Math.abs(((a!.x - b!.x) / 100) * 600)
    expect(sepY >= 110 || sepX >= 132).toBe(true)
  })
})
