import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { calculateTreeGrowth } from '@learning-hub/core/world'
import { createLowPolyTree } from '../src/lib/three/LowPolyTree'
import { plotGrowth } from '../src/lib/three/plot-stage'

describe('plotGrowth', () => {
  it('gives sapling, growing and mature three different sizes', () => {
    expect(plotGrowth('sapling')).toBeLessThan(plotGrowth('growing'))
    expect(plotGrowth('growing')).toBeLessThan(plotGrowth('mature'))
    expect(plotGrowth('mature')).toBe(1)
  })
  it('defaults unknown or missing stages to full, as the route does', () => {
    expect(plotGrowth(undefined)).toBe(1)
    expect(plotGrowth('withered')).toBe(1)
  })
  it('draws three different tree heights', () => {
    const h = (s: string) => {
      const t = createLowPolyTree({ type: 'tree_oak', growthProgress: plotGrowth(s) })
      return new THREE.Box3().setFromObject(t).getSize(new THREE.Vector3()).y
    }
    expect(h('sapling')).toBeLessThan(h('growing'))
    expect(h('growing')).toBeLessThan(h('mature'))
    expect(calculateTreeGrowth(plotGrowth('growing'))).toBeTruthy()
  })
})
