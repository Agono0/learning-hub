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
