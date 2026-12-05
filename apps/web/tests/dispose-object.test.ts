import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { disposeObject3D } from '../src/lib/three/dispose-object'

describe('disposeObject3D', () => {
  it('disposes every geometry and material once, including shared ones', () => {
    const geo = new THREE.BoxGeometry()
    const mat = new THREE.MeshStandardMaterial()
    const geoSpy = vi.spyOn(geo, 'dispose')
    const matSpy = vi.spyOn(mat, 'dispose')
    const root = new THREE.Group()
    root.add(new THREE.Mesh(geo, mat), new THREE.Mesh(geo, mat))
    const out = disposeObject3D(root)
    expect(out).toEqual({ geometries: 1, materials: 1 })
    expect(geoSpy).toHaveBeenCalledTimes(1)
    expect(matSpy).toHaveBeenCalledTimes(1)
  })

  it('handles material arrays and nested groups', () => {
    const a = new THREE.MeshBasicMaterial()
    const b = new THREE.MeshBasicMaterial()
    const spyA = vi.spyOn(a, 'dispose')
    const spyB = vi.spyOn(b, 'dispose')
    const inner = new THREE.Group()
    inner.add(new THREE.Mesh(new THREE.SphereGeometry(), [a, b]))
    const root = new THREE.Group()
    root.add(inner)
    expect(disposeObject3D(root)).toEqual({ geometries: 1, materials: 2 })
    expect(spyA).toHaveBeenCalled()
    expect(spyB).toHaveBeenCalled()
  })

  it('releases textures held by a material', () => {
    const tex = new THREE.Texture()
    const spy = vi.spyOn(tex, 'dispose')
    const root = new THREE.Mesh(
      new THREE.PlaneGeometry(),
      new THREE.MeshBasicMaterial({ map: tex }),
    )
    disposeObject3D(root)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('is safe on objects with no mesh and when called twice', () => {
    const root = new THREE.Group()
    expect(disposeObject3D(root)).toEqual({ geometries: 0, materials: 0 })
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
    disposeObject3D(mesh)
    expect(() => disposeObject3D(mesh)).not.toThrow()
  })
})
