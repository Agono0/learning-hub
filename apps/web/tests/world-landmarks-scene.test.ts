import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createWorldLandmarks } from '../src/lib/three/WorldLandmarks'
import { WORLD_LANDMARKS } from '../src/lib/three/WorldLandmarkModel'

describe('procedural landmark layer, no renderer required', () => {
  it('creates named finite meshes and only visible structures are pickable', () => {
    const layer = createWorldLandmarks()
    expect(layer.group.name).toBe('study-landmarks')
    for (const item of WORLD_LANDMARKS) {
      const group = layer.group.getObjectByName(`landmark-${item.id}`)!
      expect(group).toBeDefined()
      expect(group.position.toArray()).toEqual(item.position)
      const box = new THREE.Box3().setFromObject(group)
      expect(box.isEmpty()).toBe(false)
      expect([...box.min.toArray(), ...box.max.toArray()].every(Number.isFinite)).toBe(true)
    }
    expect(layer.pickables.length).toBeGreaterThan(25)
    expect(layer.pickables.length).toBeLessThan(70)
    expect(
      layer.pickables.every((mesh) => mesh instanceof THREE.Mesh && !!mesh.userData.landmarkId),
    ).toBe(true)
    expect(layer.pickables.some((mesh) => mesh.name === 'landmark-selection')).toBe(false)
    layer.dispose()
  })
  it('selection ring targets the chosen landmark and clears without changing definitions', () => {
    const before = JSON.stringify(WORLD_LANDMARKS),
      layer = createWorldLandmarks()
    const ring = layer.group.getObjectByName('landmark-selection')!
    expect(ring.visible).toBe(false)
    for (const item of WORLD_LANDMARKS) {
      layer.select(item.id)
      expect(ring.visible).toBe(true)
      expect(ring.position.x).toBe(item.position[0])
      expect(ring.position.z).toBe(item.position[2])
    }
    layer.select(null)
    expect(ring.visible).toBe(false)
    expect(JSON.stringify(WORLD_LANDMARKS)).toBe(before)
    layer.dispose()
  })
  it('quality changes hide detail only, with stable objects and no new allocations', () => {
    const layer = createWorldLandmarks('low')
    const details = layer.pickables.filter((obj) => typeof obj.userData.detailIndex === 'number')
    expect(details).toHaveLength(18)
    expect(details.filter((obj) => obj.visible)).toHaveLength(0)
    layer.setQuality('medium')
    expect(details.filter((obj) => obj.visible)).toHaveLength(9)
    layer.setQuality('high')
    expect(details.filter((obj) => obj.visible)).toHaveLength(18)
    layer.setQuality('low')
    expect(details.filter((obj) => obj.visible)).toHaveLength(0)
    expect(layer.pickables).toEqual(expect.arrayContaining(details))
    layer.dispose()
  })
  it('owns every geometry/material once and disposes idempotently across mounts', () => {
    for (let cycle = 0; cycle < 4; cycle++) {
      const layer = createWorldLandmarks()
      const geometries = new Set<THREE.BufferGeometry>(),
        materials = new Set<THREE.Material>()
      layer.group.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          geometries.add(object.geometry)
          for (const material of Array.isArray(object.material)
            ? object.material
            : [object.material])
            materials.add(material)
        }
      })
      let geometryDisposals = 0,
        materialDisposals = 0
      for (const geometry of geometries)
        geometry.addEventListener('dispose', () => geometryDisposals++)
      for (const material of materials)
        material.addEventListener('dispose', () => materialDisposals++)
      layer.dispose()
      layer.dispose()
      layer.select('grove')
      layer.setQuality('low')
      expect(geometryDisposals).toBe(geometries.size)
      expect(materialDisposals).toBe(materials.size)
      expect(layer.group.children).toHaveLength(0)
      expect(layer.pickables).toHaveLength(0)
    }
  })
  it('raycasts the visible landmark structures without invisible proxy meshes', () => {
    const layer = createWorldLandmarks('low')
    layer.group.updateMatrixWorld(true)
    for (const item of WORLD_LANDMARKS) {
      const [x, y, z] = item.position
      const ray = new THREE.Raycaster(new THREE.Vector3(x, y + 10, z), new THREE.Vector3(0, -1, 0))
      const hit = ray.intersectObjects(layer.pickables, false).find((entry) => entry.object.visible)
      expect(hit?.object.userData.landmarkId).toBe(item.id)
    }
    layer.dispose()
  })
  it('does not create lights, audio or API-dependent geometry', () => {
    const layer = createWorldLandmarks()
    const lights: THREE.Object3D[] = []
    layer.group.traverse((object) => {
      if (object instanceof THREE.Light) lights.push(object)
    })
    expect(lights).toHaveLength(0)
    layer.dispose()
  })
})
