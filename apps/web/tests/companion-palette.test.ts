import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { DEFAULT_MARKET_CATALOG } from '@learning-hub/core/world'
import { FALLBACK_COMPANION_PALETTE, companionPalette } from '../src/lib/three/companion-palette'
import { createLowPolyCompanion } from '../src/lib/three/LowPolyCompanion'

const companions = DEFAULT_MARKET_CATALOG.filter((i) => i.category === 'companion')

function firstFurColor(id: string): number {
  const group = createLowPolyCompanion({ companionId: id }).group
  let color = -1
  group.traverse((n) => {
    const m = (n as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
    if (color === -1 && m && 'color' in m) color = m.color.getHex()
  })
  return color
}

describe('companionPalette', () => {
  it('reads the catalog colours for every companion', () => {
    expect(companions.length).toBeGreaterThanOrEqual(8)
    for (const item of companions) {
      const p = companionPalette(item.id)
      const props = item.previewProps as Record<string, string>
      expect(p.bodyColor, item.id).toBe(props.bodyColor)
      expect(p.bellyColor, item.id).toBe(props.bellyColor)
      expect(p.emissive, item.id).toBe(props.emissive)
    }
  })

  it('gives each companion its own body colour', () => {
    const colors = new Set(companions.map((c) => companionPalette(c.id).bodyColor))
    expect(colors.size).toBeGreaterThan(5)
  })

  it('falls back for an unknown id', () => {
    expect(companionPalette('comp_missing')).toEqual(FALLBACK_COMPANION_PALETTE)
  })

  it('paints the built mesh with the catalog colour, not the shared brown', () => {
    const fox = companionPalette('comp_fox').bodyColor
    expect(firstFurColor('comp_fox')).toBe(new THREE.Color(fox).getHex())
    expect(firstFurColor('comp_fox')).not.toBe(firstFurColor('comp_cat'))
  })
})
