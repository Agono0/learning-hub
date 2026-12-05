import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import {
  clampTimerProgress,
  createClockworkTimer,
  createCrystalTimer,
  createHourglassTimer,
} from '../src/lib/three/Timer3DEngine'

function finiteMatrices(root: THREE.Object3D): boolean {
  root.updateMatrixWorld(true)
  let ok = true
  root.traverse((n) => {
    if (n.matrixWorld.elements.some((e) => !Number.isFinite(e))) ok = false
  })
  return ok
}

describe('clampTimerProgress', () => {
  it('clamps and removes NaN', () => {
    expect(clampTimerProgress(-1)).toBe(0)
    expect(clampTimerProgress(3)).toBe(1)
    expect(clampTimerProgress(Number.NaN)).toBe(0)
    expect(clampTimerProgress(0.4)).toBe(0.4)
  })
})

describe('themed timers with bad progress', () => {
  it('hourglass stays finite and sand never goes negative', () => {
    const t = createHourglassTimer()
    for (const p of [Number.NaN, -2, 5, 1]) {
      t.setProgress(p)
      expect(finiteMatrices(t.group)).toBe(true)
    }
  })
  it('clockwork hand stays within one turn', () => {
    const t = createClockworkTimer()
    t.setProgress(9)
    expect(finiteMatrices(t.group)).toBe(true)
    let maxRot = 0
    t.group.traverse((n) => {
      maxRot = Math.max(maxRot, Math.abs(n.rotation.z))
    })
    expect(maxRot).toBeLessThanOrEqual(Math.PI * 2 + 1e-9)
  })
  it('crystal stays finite with NaN progress', () => {
    const t = createCrystalTimer()
    t.setProgress(Number.NaN)
    expect(finiteMatrices(t.group)).toBe(true)
  })
})
