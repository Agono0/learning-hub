import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { DEFAULT_MARKET_CATALOG } from '@learning-hub/core/world'
import { DECOR_PALETTE_KEYS, decorPalette } from '../src/lib/three/decor-palette'
import { createLowPolyDecor } from '../src/lib/three/LowPolyDecor'

const decor = DEFAULT_MARKET_CATALOG.filter((i) => i.category === 'decor')

describe('decor palette', () => {
  it('only uses keys the builder reads', () => {
    for (const item of decor) {
      const keys = Object.keys((item.previewProps ?? {}) as object)
      const unknown = keys.filter((k) => !(DECOR_PALETTE_KEYS as readonly string[]).includes(k))
      expect(unknown, item.id).toEqual([])
    }
  })

  it('returns the row colours and nothing for an unknown id', () => {
    expect(decorPalette('decor_lantern_post').glow).toMatch(/^#/)
    expect(decorPalette('decor_missing')).toEqual({})
  })

  it('tints the structure with the row colour', () => {
    const inst = createLowPolyDecor('decor_bench', { color: '#112233' })
    let found = false
    inst.group.traverse((n) => {
      const m = (n as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
      if (m && m.color.getHex() === 0x112233) found = true
    })
    expect(found).toBe(true)
  })
})

describe('every catalog decor id has a structure', () => {
  it('is not the grey fallback stone', () => {
    for (const item of decor) {
      const inst = createLowPolyDecor(item.id, decorPalette(item.id))
      let meshes = 0
      inst.group.traverse((n) => {
        if ((n as THREE.Mesh).isMesh) meshes++
      })
      expect(meshes, item.id).toBeGreaterThan(1)
    }
  })
})

describe('decor dispose frees materials too', () => {
  it('disposes the materials of a built structure', () => {
    const inst = createLowPolyDecor('decor_well')
    const mats = new Set<THREE.Material>()
    inst.group.traverse((n) => {
      const m = (n as THREE.Mesh).material as THREE.Material | undefined
      if (m) mats.add(m)
    })
    const disposed = new Set<THREE.Material>()
    for (const m of mats) m.addEventListener('dispose', () => disposed.add(m))
    inst.dispose()
    expect(mats.size).toBeGreaterThan(0)
    expect(disposed.size).toBe(mats.size)
  })
})

describe('well geometry', () => {
  it('shows the water above the stone cap and keeps the posts under the roof', () => {
    const inst = createLowPolyDecor('decor_well')
    const meshes: THREE.Mesh[] = []
    inst.group.traverse((n) => {
      if ((n as THREE.Mesh).isMesh) meshes.push(n as THREE.Mesh)
    })
    const water = meshes.find((m) => m.geometry.type === 'CircleGeometry')!
    expect(water.position.y).toBeGreaterThan(0.9)
    const posts = meshes.filter(
      (m) => m.geometry.type === 'CylinderGeometry' && Math.abs(m.position.x) > 0.5,
    )
    expect(posts).toHaveLength(2)
    for (const post of posts) {
      const h = (post.geometry as THREE.CylinderGeometry).parameters.height
      expect(post.position.y + h / 2).toBeLessThanOrEqual(2.0 + 1e-6)
    }
  })
})
