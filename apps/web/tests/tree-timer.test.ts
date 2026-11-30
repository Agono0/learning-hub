import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { createTreeTimer } from '../src/lib/three/Timer3DEngine'

function geometries(root: THREE.Object3D): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = []
  root.traverse((n) => {
    const g = (n as THREE.Mesh).geometry
    if (g) out.push(g)
  })
  return out
}

function track(list: THREE.BufferGeometry[]) {
  const disposed = new Set<THREE.BufferGeometry>()
  for (const g of list) g.addEventListener('dispose', () => disposed.add(g))
  return disposed
}

describe('createTreeTimer', () => {
  it('disposes the previous tree when it grows to a new stage', () => {
    const timer = createTreeTimer('tree_oak')
    timer.setProgress(0.2)
    const old = [...new Set(geometries(timer.group))]
    const disposed = track(old)
    timer.setProgress(0.6)
    expect(old.length).toBeGreaterThan(0)
    expect(disposed.size).toBe(old.length)
  })

  it('does not rebuild for a change under three percent', () => {
    const timer = createTreeTimer('tree_oak')
    timer.setProgress(0.3)
    const before = timer.group.children[0]
    timer.setProgress(0.31)
    expect(timer.group.children[0]).toBe(before)
  })

  it('keeps the turn of the tree across a rebuild', () => {
    const timer = createTreeTimer('tree_oak')
    timer.setProgress(0.2)
    timer.update(4)
    const turn = timer.group.children[0]!.rotation.y
    expect(turn).toBeGreaterThan(0)
    timer.setProgress(0.7)
    expect(timer.group.children[0]!.rotation.y).toBeCloseTo(turn, 6)
  })

  it('frees the tree on dispose and leaves no children', () => {
    const timer = createTreeTimer('tree_oak')
    timer.setProgress(0.5)
    const live = [...new Set(geometries(timer.group))]
    const disposed = track(live)
    timer.dispose()
    expect(disposed.size).toBe(live.length)
    expect(timer.group.children).toHaveLength(0)
  })
})

describe('every timer theme frees its geometry on dispose', () => {
  it('has no empty dispose', async () => {
    const eng = await import('../src/lib/three/Timer3DEngine')
    const makers = [
      eng.createTreeTimer,
      eng.createHourglassTimer,
      eng.createCampfireTimer,
      eng.createClockworkTimer,
      eng.createCrystalTimer,
    ]
    for (const make of makers) {
      const timer = make()
      timer.setProgress(0.5)
      const live = [...new Set(geometries(timer.group))]
      expect(live.length).toBeGreaterThan(0)
      const disposed = track(live)
      timer.dispose()
      expect(disposed.size, make.name).toBe(live.length)
    }
  })
})
