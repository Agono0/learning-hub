import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { capDecorLights } from '../src/lib/three/decor-lights'

const lit = () => {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(), new THREE.PointLight(0xffffff, 1))
  return g
}
const count = (gs: THREE.Object3D[]) => {
  let n = 0
  for (const g of gs) g.traverse((o) => (o as THREE.Light).isLight && n++)
  return n
}

describe('capDecorLights', () => {
  it('keeps the first lights and removes the rest', () => {
    const gs = [lit(), lit(), lit(), lit(), lit(), lit()]
    expect(capDecorLights(gs, 4)).toBe(2)
    expect(count(gs)).toBe(4)
    expect(count([gs[0]])).toBe(1)
    expect(count([gs[5]])).toBe(0)
  })
  it('leaves meshes and an under-cap scene alone', () => {
    const gs = [lit(), lit()]
    expect(capDecorLights(gs, 4)).toBe(0)
    expect(gs[0].children).toHaveLength(2)
  })
})
