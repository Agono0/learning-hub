import { expect, it } from 'vitest'
import { isGraphActivationKey, layoutLocalGraph } from '@/components/pages/LinksPanel'

it('puts the centre in the middle and every neighbour on a ring, without overlap', () => {
  const nodes = ['c', ...Array.from({ length: 11 }, (_, i) => `n${i}`)].map((id) => ({
    id,
    title: id,
    degree: 1,
  }))
  const pos = layoutLocalGraph({ nodes, edges: [] }, 'c')
  expect(pos.get('c')).toEqual({ x: 120, y: 120 })
  expect(pos.size).toBe(12)
  const keys = new Set([...pos.values()].map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`))
  expect(keys.size).toBe(12)
})

it('opens a graph node with Enter and Space only', () => {
  expect(isGraphActivationKey('Enter')).toBe(true)
  expect(isGraphActivationKey(' ')).toBe(true)
  expect(isGraphActivationKey('Tab')).toBe(false)
  expect(isGraphActivationKey('a')).toBe(false)
})
