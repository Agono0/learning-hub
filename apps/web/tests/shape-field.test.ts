import { describe, expect, it } from 'vitest'
import { scatterShapes } from '@/components/ui/card-aura'

/** The page scatter must be stable per route and never pile shapes on each other. */
describe('scatterShapes', () => {
  const routes = ['/', '/courses', '/decks', '/settings', '/a', '/b', '/c', '/d']

  it('is deterministic per route', () => {
    for (const route of routes) expect(scatterShapes(route)).toEqual(scatterShapes(route))
  })

  it('places five shapes and keeps blobs small', () => {
    for (const route of routes) {
      const shapes = scatterShapes(route)
      expect(shapes).toHaveLength(5)
      for (const s of shapes) expect(s.size).toBeLessThanOrEqual(12)
    }
  })

  it('never overlaps two shapes (landscape and portrait screens)', () => {
    for (const route of routes) {
      const shapes = scatterShapes(route)
      for (let i = 0; i < shapes.length; i += 1) {
        for (let j = i + 1; j < shapes.length; j += 1) {
          const a = shapes[i]!
          const b = shapes[j]!
          const dx = Math.abs(a.x - b.x)
          const dy = Math.abs(a.y - b.y)
          const gap = Math.min(Math.hypot(dx * 1.6, dy), Math.hypot(dx, dy * 1.6))
          expect(gap).toBeGreaterThan((a.size + b.size) / 2)
        }
      }
    }
  })
})
